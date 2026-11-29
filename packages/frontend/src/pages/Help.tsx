import type { Component } from 'solid-js';
import { Title } from '@solidjs/meta';

const Help: Component = () => (
  <div class="container--sm">
    <Title>Help &amp; Support - Manifest</Title>
    <h1>Help &amp; Support</h1>
    <p>For account or access questions, contact your instance administrator.</p>
    <p><a href="https://github.com/tunwinlat/manifest#readme">Read the setup guide</a></p>
    <p><a href="https://github.com/tunwinlat/manifest/issues">Report a gateway issue</a></p>
  </div>
);

export default Help;
