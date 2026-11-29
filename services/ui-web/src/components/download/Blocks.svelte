<script lang="ts">
  // A run of sentences and commands for one system. In a sentence's parts, every second part is code.
  import type { Block } from "../../content/release";
  import Command from "./Command.svelte";

  interface Props {
    blocks: Block[];
  }
  let { blocks }: Props = $props();
</script>

{#each blocks as b, i (i)}
  {#if b.kind === "command"}
    <Command text={b.text} />
  {:else}
    <p>
      {#each b.parts as part, k (k)}{#if k % 2 === 1}<code>{part}</code>{:else}{part}{/if}{/each}
    </p>
  {/if}
{/each}

<style>
  p {
    margin: 0;
    font: 17px / 1.55 var(--font-prose);
    color: var(--sand-2);
  }
  code {
    font-size: 0.85em;
    background: var(--ground);
    color: var(--sand);
    padding: 1px 6px;
    border-radius: 5px;
  }
</style>
