<script lang="ts">
  // The Download page's body: the system picker, the picked system's download, install steps and
  // notes, every download in a table, and the command that verifies the picked one. It renders with
  // the first system picked, so the page is whole without JavaScript, then picks the visitor's own.
  import { onMount } from "svelte";
  import type { View } from "../../content/release";
  import { copy } from "../../lib/copy";
  import { guessSystem } from "../../lib/platform";
  import Blocks from "./Blocks.svelte";
  import Command from "./Command.svelte";

  interface Props {
    views: View[];
    sums: string;
  }
  let { views, sums }: Props = $props();
  const t = copy.downloadPage;
  let picked = $state(0);
  const v = $derived(views[picked]);
  let shaCopied = $state(false);

  onMount(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const id = guessSystem({ uaPlatform: nav.userAgentData?.platform, platform: nav.platform ?? "", userAgent: nav.userAgent });
    picked = Math.max(0, views.findIndex((x) => x.id === id));
  });

  function pick(i: number) {
    picked = i;
    shaCopied = false;
  }

  async function copySha() {
    try {
      await navigator.clipboard.writeText(v.sha256);
      shaCopied = true;
    } catch {
      // No clipboard (an insecure page, or refused): the hash can still be selected.
    }
  }
</script>

<div class="systems" role="group" aria-label={t.systemGroup}>
  {#each views as x, i (x.id)}
    <button type="button" aria-pressed={i === picked} onclick={() => pick(i)}>{x.name}</button>
  {/each}
</div>

<section class="card" aria-label={v.name}>
  <div class="get">
    <a class="pill sun" href={v.href}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 V16" /><path d="M6 11 L12 17 L18 11" /><path d="M5 20 H19" /></svg>
      {t.downloadFor(v.name)}
    </a>
    <div class="about">
      <span class="file">{v.file}</span>
      <span>{v.size} · {v.runsOn}</span>
    </div>
  </div>
  <div class="sha">
    <span class="label">{t.sha256}</span>
    <code>{v.sha256}</code>
    <button type="button" class="quiet" onclick={copySha}>{shaCopied ? copy.copied : t.copy}</button>
  </div>
</section>

<section class="install" aria-labelledby="install">
  <div class="steps">
    <h2 id="install">{t.install}</h2>
    {#key v.id}<Blocks blocks={v.install} />{/key}
  </div>
  {#if v.needs.length > 0 || v.caveat.length > 0}
    <aside>
      {#if v.needs.length > 0}
        <h2>{t.needed}</h2>
        {#key v.id}<Blocks blocks={v.needs} />{/key}
      {/if}
      {#if v.caveat.length > 0}
        <h2>{t.unsigned}</h2>
        {#key v.id}<Blocks blocks={v.caveat} />{/key}
      {/if}
    </aside>
  {/if}
</section>

<section class="all" aria-labelledby="all">
  <h2 id="all">{t.all}</h2>
  <div class="table">
    <table>
      <thead>
        <tr>
          <th scope="col">{t.columns.system}</th>
          <th scope="col">{t.columns.file}</th>
          <th scope="col">{t.columns.size}</th>
          <th scope="col">{t.columns.sha256}</th>
        </tr>
      </thead>
      <tbody>
        {#each views as x (x.id)}
          <tr>
            <td>{x.name}<div class="runs">{x.runsOn}</div></td>
            <td><a class="file" href={x.href}>{x.file}</a></td>
            <td class="size">{x.size}</td>
            <td class="hash" title={x.sha256}>{x.sha256.slice(0, 16)}…</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <h3>{t.verify}</h3>
  {#key v.id}<Command text={v.verify} />{/key}
  <a class="file sums" href={sums}>SHA256SUMS</a>
</section>

<style>
  h2 {
    margin: 0;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.8px;
  }
  aside h2 {
    font-size: 20px;
    letter-spacing: 0;
  }
  h3 {
    margin: 8px 0 0;
    font-size: 18px;
    font-weight: 800;
  }
  .systems {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .systems button {
    min-height: var(--target);
    padding: 0 18px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--line-strong);
    background: transparent;
    color: var(--sand-2);
    font: 600 15px var(--font-ui);
  }
  .systems button[aria-pressed="true"] {
    background: var(--sand);
    border-color: var(--sand);
    color: var(--night);
    font-weight: 800;
  }
  .card {
    background: var(--ground);
    border: 1px solid var(--line);
    border-radius: 24px;
    padding: 28px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .get {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 24px;
  }
  .get .pill {
    min-height: 54px;
    padding: 0 28px;
    font-size: 17px;
  }
  .about {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    font-size: 14px;
    color: var(--dust);
  }
  .file {
    font: 14px var(--font-code);
    overflow-wrap: anywhere;
  }
  .about .file {
    color: var(--sand-2);
  }
  .sha {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    border-top: 1px dashed var(--line-strong);
    padding-top: 18px;
  }
  .label {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 1px;
    color: var(--dust);
  }
  .sha code {
    flex: 1 1 320px;
    min-width: 0;
    font-size: 14px;
    color: var(--sand-2);
    overflow-wrap: anywhere;
  }
  .sha button {
    border: 1px solid var(--line-strong);
    background: transparent;
    color: var(--sand-2);
  }
  .install {
    display: flex;
    flex-wrap: wrap;
    gap: 32px 48px;
    align-items: flex-start;
  }
  .steps {
    flex: 999 1 520px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  aside {
    flex: 1 1 280px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: var(--bar);
    border: 1px solid var(--line);
    border-radius: 20px;
    padding: 24px;
  }
  .all {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .table {
    overflow-x: auto;
    border: 1px solid var(--line);
    border-radius: var(--radius-code);
  }
  table {
    width: 100%;
    min-width: 760px;
    border-collapse: collapse;
    font-size: 15px;
  }
  th {
    background: var(--bar);
    text-align: left;
    font-weight: 600;
    color: var(--dust);
  }
  th,
  td {
    padding: 12px 18px;
  }
  td {
    border-top: 1px solid var(--line);
  }
  .runs {
    font-size: 13px;
    color: var(--dust);
  }
  .size {
    color: var(--sand-2);
    white-space: nowrap;
  }
  .hash {
    font: 13px var(--font-code);
    color: var(--dust);
  }
  .sums {
    align-self: flex-start;
  }
  @media (max-width: 640px) {
    .card {
      padding: 20px;
    }
  }
</style>
