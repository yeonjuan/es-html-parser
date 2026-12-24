import type { TokenizerState } from "../../types";
import { Chars, CharsType } from "../chars";
import { CharsBuffer } from "../chars-buffer";

/**
 * Reads content that is text up to the matching end tag (`</tagName>`).
 * The decision buffer only holds characters that can still become that end tag.
 */
export function parseRawText(
  chars: CharsBuffer,
  state: TokenizerState,
  tagName: string,
  parseEndTag: (state: TokenizerState) => void
) {
  if (!chars.hasTemplate()) {
    const value = chars.value();

    if (isEndTag(value, tagName)) {
      return parseEndTag(state);
    }

    if (isIncompleteEndTag(value, tagName)) {
      state.sourceCode.next();
      return;
    }

    if (value.length > 1 && value.endsWith("<")) {
      return parseEndTagRestart(state);
    }
  }

  state.accumulatedContent.concatBuffer(state.decisionBuffer);
  state.decisionBuffer.clear();
  state.sourceCode.next();
}

function isIncompleteEndTag(value: string, tagName: string): boolean {
  const endTagStart = `</${tagName}`;
  const lowerCased = value.toLowerCase();

  return (
    endTagStart.startsWith(lowerCased) || lowerCased.trimEnd() === endTagStart
  );
}

function isEndTag(value: string, tagName: string): boolean {
  return (
    value.endsWith(">") &&
    value.slice(0, -1).trimEnd().toLowerCase() === `</${tagName}`
  );
}

/**
 * In "<</script>" or "</ </script>", the last "<" can start the end tag.
 * Only the characters before it are content.
 */
function parseEndTagRestart(state: TokenizerState) {
  const value = state.decisionBuffer.value();
  const index = state.sourceCode.index();

  state.accumulatedContent.concat(
    new Chars(CharsType.HTML, value.slice(0, -1), [
      index - (value.length - 1),
      index,
    ])
  );
  state.decisionBuffer.clear();
  state.decisionBuffer.concat(
    new Chars(CharsType.HTML, "<", [index, index + 1])
  );
  state.sourceCode.next();
}
