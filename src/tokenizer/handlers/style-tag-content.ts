import { TokenizerContextTypes, TokenTypes } from "../../constants";
import { Range, TokenizerState } from "../../types";
import { calculateTokenPosition, createParts } from "../../utils";
import { CharsBuffer } from "../chars-buffer";
import { parseRawText } from "./raw-text";

export function parse(chars: CharsBuffer, state: TokenizerState) {
  parseRawText(chars, state, "style", parseClosingStyleTag);
}

function parseClosingStyleTag(state: TokenizerState) {
  if (state.accumulatedContent.value() !== "") {
    const position = calculateTokenPosition(state, { keepBuffer: false });
    state.tokens.push({
      type: TokenTypes.StyleTagContent,
      value: state.accumulatedContent.value(),
      range: position.range,
      loc: position.loc,
      parts: createParts(state, TokenTypes.StyleTagContent),
    });
  }

  const range: Range = [
    state.sourceCode.index() - (state.decisionBuffer.length() - 1),
    state.sourceCode.index() + 1,
  ];

  state.tokens.push({
    type: TokenTypes.CloseStyleTag,
    value: state.decisionBuffer.value(),
    range,
    loc: state.sourceCode.getLocationOf(range),
  });

  state.accumulatedContent.clear();
  state.decisionBuffer.clear();
  state.currentContext = TokenizerContextTypes.Data;
  state.sourceCode.next();
}
