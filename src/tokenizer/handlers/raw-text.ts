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
    const char = state.sourceCode.current().value;

    if (value.length > 1 && char === "<") {
      return parseEndTagRestart(state);
    }

    if (isInEndTag(value, char, tagName)) {
      if (char === ">") {
        return parseEndTag(state);
      }
      state.sourceCode.next();
      return;
    }

    if (`</${tagName}`.startsWith(value.toLowerCase())) {
      state.sourceCode.next();
      return;
    }
  }

  state.accumulatedContent.concatBuffer(state.decisionBuffer);
  state.decisionBuffer.clear();
  state.sourceCode.next();
}

/**
 * A whitespace, "/" or ">" after `</tagName` makes it an end tag.
 * Everything from there up to ">" belongs to it, e.g. `</script type="module">`.
 */
function isInEndTag(value: string, char: string, tagName: string): boolean {
  const extraLength = value.length - "</".length - tagName.length;

  return extraLength > 1 || (extraLength === 1 && /[\s/>]/.test(char));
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
