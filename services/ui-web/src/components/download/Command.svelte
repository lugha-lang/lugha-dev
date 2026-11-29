<script lang="ts">
  // One command to copy, in a code box with its Copy button. Without a clipboard the button stays as
  // it is and the command can still be selected.
  import { copy } from "../../lib/copy";

  interface Props {
    text: string;
  }
  let { text }: Props = $props();
  let copied = $state(false);

  async function copyIt() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // No clipboard (an insecure page, or refused): nothing to say.
    }
  }
</script>

<div class="box">
  <pre>{text}</pre>
  <button type="button" class="quiet" aria-label={copy.downloadPage.copyThis(text.split("\n")[0])} onclick={copyIt}>
    {copied ? copy.copied : copy.downloadPage.copy}
  </button>
</div>

<style>
  .box {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    background: var(--ground);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 8px 8px 8px 18px;
  }
  pre {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding: 8px 0;
    font: var(--code-size) / 1.7 var(--font-code);
    color: var(--code-text);
    /* Long commands wrap rather than scroll, so nothing in the box needs the keyboard to reach it;
       Copy still copies the command as one line. */
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  button {
    flex-shrink: 0;
    border: 1px solid var(--line-strong);
    background: var(--bar);
    color: var(--sand-2);
  }
</style>
