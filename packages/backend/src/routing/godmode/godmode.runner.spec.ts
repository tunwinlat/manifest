import {
  GodmodeRunner,
  completionResponse,
  normalizeCompletion,
  scoreCompletion,
} from './godmode.runner';
import type { GodmodePlan } from './godmode.service';
import type { ProxyResult } from '../proxy/proxy.service';
import type { GodmodeMode, ModelRoute } from 'manifest-shared';
import { handleStreamResponse } from '../proxy/proxy-response-handler';
import type { ProxyApiMode } from '../proxy/proxy-types';

const route = (model: string): ModelRoute => ({
  provider: 'openai',
  authType: 'subscription',
  model,
  keyLabel: 'Work',
});
const plan = (mode: GodmodeMode): GodmodePlan => ({
  config: { enabled: true, mode },
  routes: [route('a'), route('b')],
});
const body = { messages: [{ role: 'user', content: 'Explain sorting' }] };
const completion = (text = 'Answer', extra = {}) => ({
  id: 'chat-test',
  object: 'chat.completion',
  created: 1,
  model: 'test',
  choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
  usage: { prompt_tokens: 2, completion_tokens: 3 },
  ...extra,
});

function result(model: string, content = completion(), status = 200): ProxyResult {
  const attempt = {
    id: model,
    attemptNumber: 1,
    startedAtMs: 1,
    startedAt: '',
    pendingWrite: Promise.resolve(true),
    completeFailure: jest.fn().mockResolvedValue(undefined),
    completeSuccess: jest.fn().mockResolvedValue(undefined),
    finishRecording: jest.fn().mockResolvedValue(undefined),
  };
  return {
    forward: {
      response: Response.json(content, { status }),
      isGoogle: false,
      isAnthropic: false,
      isChatGpt: false,
      attempt,
    },
    meta: {
      model,
      provider: 'openai',
      auth_type: 'subscription',
      tier: 'default',
      reason: 'godmode',
      confidence: 1,
      attempt,
    },
  };
}

describe('GODMOD3 execution', () => {
  const runner = new GodmodeRunner();

  it('Classic returns the first usable completion and cancels outstanding work', async () => {
    let cancelled = false;
    const execute = jest.fn(
      (r: ModelRoute, _body: Record<string, unknown>, signal?: AbortSignal) => {
        if (r.model === 'a')
          return new Promise<ProxyResult>((_resolve, reject) => {
            signal!.addEventListener(
              'abort',
              () => {
                cancelled = true;
                reject(new Error('aborted'));
              },
              { once: true },
            );
          });
        return Promise.resolve(result('b'));
      },
    );
    const selected = await runner.run(plan('classic'), body, execute);
    expect(selected.meta.model).toBe('b');
    expect(selected.meta.reason).toBe('godmode:classic');
    expect(selected.forward.wireFormat).toBe('openai_chat_completions');
    expect(cancelled).toBe(true);
    expect(execute.mock.calls[0][1].stream).toBe(false);
  });

  it.each([
    { message: { role: 'assistant', content: 'One' }, finish_reason: 'length' },
    {
      message: { role: 'assistant', content: null, refusal: 'Unable to comply.' },
      finish_reason: 'stop',
    },
  ])('preserves a usable provider choice: %j', async (choice) => {
    const selected = await runner.run(
      { ...plan('classic'), routes: [route('a')] },
      body,
      async () => result('a', completion('', { choices: [choice] })),
    );
    expect((await selected.forward.response.json()).choices).toEqual([choice]);
  });

  it('ULTRAPLINIAN ranks completions and finalizes successful unselected attempts', async () => {
    const short = result('a');
    const long = result('b', completion('A detailed explanation '.repeat(40)));
    const selected = await runner.run(plan('ultraplinian'), body, async (r) =>
      r.model === 'a' ? short : long,
    );
    expect(selected.meta.model).toBe('b');
    expect(short.forward.attempt!.completeSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        usage: { prompt_tokens: 2, completion_tokens: 3 },
        reason: 'godmode:ultraplinian:candidate',
      }),
    );
    expect(long.forward.attempt!.completeSuccess).not.toHaveBeenCalled();
  });

  it('Consortium synthesizes using the selected subscription and original instructions', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce(result('a'))
      .mockResolvedValueOnce(result('b'))
      .mockResolvedValueOnce(result('a', completion('Synthesis')));
    const selected = await runner.run(plan('consortium'), body, execute);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(execute.mock.calls[2][0]).toEqual(route('a'));
    expect(execute.mock.calls[2][1].messages[0]).toEqual(body.messages[0]);
    expect((await selected.forward.response.json()).choices[0].message.content).toBe('Synthesis');
  });

  it('falls back to a collected completion and finalizes failed synthesis', async () => {
    const synthesis = result('a', completion(), 429);
    const execute = jest
      .fn()
      .mockResolvedValueOnce(result('a'))
      .mockResolvedValueOnce(result('b'))
      .mockResolvedValueOnce(synthesis);
    const selected = await runner.run(plan('consortium'), body, execute);
    expect(selected.forward.response.ok).toBe(true);
    expect(synthesis.forward.attempt!.completeFailure).toHaveBeenCalledWith(
      expect.objectContaining({ status: 429, superseded: true }),
    );
  });

  it('keeps a complete tool call intact and skips synthesis', async () => {
    const toolCall = {
      id: 'call-1',
      type: 'function',
      function: { name: 'read', arguments: '{"file":"x"}' },
    };
    const tools = completion('', {
      choices: [
        {
          message: { role: 'assistant', content: null, tool_calls: [toolCall] },
          finish_reason: 'tool_calls',
        },
      ],
    });
    const execute = jest
      .fn()
      .mockResolvedValueOnce(result('a', tools))
      .mockResolvedValueOnce(result('b'));
    const selected = await runner.run(plan('consortium'), { ...body, tools: [{}] }, execute);
    expect(execute).toHaveBeenCalledTimes(2);
    expect((await selected.forward.response.json()).choices[0].message.tool_calls).toEqual([
      toolCall,
    ]);
  });

  it('returns an upstream error when every candidate fails', async () => {
    const a = result('a', completion(), 429);
    const b = result('b', completion(), 503);
    const selected = await runner.run(plan('ultraplinian'), body, async (r) =>
      r.model === 'a' ? a : b,
    );
    expect(selected.forward.response.status).toBe(503);
    expect(a.forward.attempt!.completeFailure).toHaveBeenCalledWith(
      expect.objectContaining({ superseded: true }),
    );
    expect(b.forward.attempt!.completeFailure).not.toHaveBeenCalled();
  });

  it('handles empty and malformed responses without leaving a pending candidate', async () => {
    const empty = result('a', completion(''));
    const selected = await runner.run(plan('ultraplinian'), body, async (r) =>
      r.model === 'a' ? empty : result('b'),
    );
    expect(selected.meta.model).toBe('b');
    expect(empty.forward.attempt!.completeFailure).toHaveBeenCalledWith(
      expect.objectContaining({ status: 502 }),
    );
  });

  it('supports a single-model pool without an extra synthesis call', async () => {
    const execute = jest.fn().mockResolvedValue(result('a'));
    await runner.run({ ...plan('consortium'), routes: [route('a')] }, body, execute);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('emits standard SSE including tool indexes, usage and termination', async () => {
    const response = completionResponse(
      completion('', {
        choices: [
          {
            message: {
              role: 'assistant',
              tool_calls: [
                { id: 'tool', type: 'function', function: { name: 'read', arguments: '{}' } },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
      }),
      true,
    );
    const sse = await response.text();
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(sse).toContain('"index":0');
    expect(sse).toContain('"completion_tokens":3');
    expect(sse).toContain('data: [DONE]');
  });

  it('normalizes Anthropic and Google provider responses', async () => {
    const anthropic = result('claude', {
      id: 'msg',
      type: 'message',
      role: 'assistant',
      model: 'claude',
      content: [{ type: 'text', text: 'Hello' }],
      stop_reason: 'end_turn',
      usage: { input_tokens: 2, output_tokens: 1 },
    } as never);
    anthropic.forward.isAnthropic = true;
    expect((await normalizeCompletion(anthropic)).choices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: expect.objectContaining({ content: 'Hello' }) }),
      ]),
    );
    const google = result('gemini', {
      candidates: [{ content: { parts: [{ text: 'Hello' }] }, finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 1 },
    } as never);
    google.forward.isGoogle = true;
    expect(scoreCompletion(await normalizeCompletion(google))).toBeGreaterThan(0);
  });

  it('normalizes the ChatGPT subscription SSE response', async () => {
    const chatgpt = result('gpt');
    chatgpt.forward.isChatGpt = true;
    chatgpt.forward.response = new Response(
      'data: ' +
        JSON.stringify({
          type: 'response.completed',
          response: {
            id: 'resp',
            output: [
              {
                type: 'message',
                role: 'assistant',
                content: [{ type: 'output_text', text: 'Hello' }],
              },
            ],
            usage: { input_tokens: 2, output_tokens: 1 },
          },
        }) +
        '\n\n',
      { headers: { 'content-type': 'text/event-stream' } },
    );
    expect(scoreCompletion(await normalizeCompletion(chatgpt))).toBeGreaterThan(0);
  });

  it.each<ProxyApiMode>(['chat_completions', 'responses', 'messages'])(
    'streams a selected native response through the %s handler',
    async (apiMode) => {
      const native = result('claude', {
        id: 'msg',
        type: 'message',
        role: 'assistant',
        model: 'claude',
        content: [{ type: 'text', text: 'Hello' }],
        stop_reason: 'end_turn',
        usage: { input_tokens: 2, output_tokens: 1 },
      } as never);
      native.forward.isAnthropic = true;
      native.forward.wireFormat = 'anthropic_messages';
      native.meta.provider = 'anthropic';
      const selected = await runner.run(
        { ...plan('ultraplinian'), routes: [route('claude')] },
        { ...body, stream: true },
        async () => native,
      );
      const chunks: string[] = [];
      const res = {
        status: jest.fn().mockReturnThis(),
        setHeader: jest.fn(),
        flushHeaders: jest.fn(),
        write: jest.fn((chunk: string) => {
          chunks.push(chunk);
          return true;
        }),
        end: jest.fn(),
        writableEnded: false,
      };
      const usage = await handleStreamResponse(
        res as never,
        selected.forward,
        selected.meta,
        {},
        {} as never,
        undefined,
        undefined,
        undefined,
        apiMode,
      );
      expect(chunks.join('')).toContain('Hello');
      expect(res.end).toHaveBeenCalled();
      expect(usage).toEqual(expect.objectContaining({ prompt_tokens: 2, completion_tokens: 1 }));
    },
  );
});
