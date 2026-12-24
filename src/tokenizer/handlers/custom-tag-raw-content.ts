import { TokenizerContextTypes, TokenTypes } from "../../constants";
import { calculateTokenPosition, createParts } from "../../utils";
import { Range, TokenizerState } from "../../types";
import { CharsBuffer } from "../chars-buffer";
import { parseRawText } from "./raw-text";

export function parse(chars: CharsBuffer, state: TokenizerState) {
  const tagName =
    state.contextParams[TokenizerContextTypes.CustomTagRawContent]?.tagName!;

  parseRawText(chars, state, tagName, parseClosingCustomTag);
}

function parseClosingCustomTag(state: TokenizerState) {
  if (state.accumulatedContent.value() !== "") {
    const position = calculateTokenPosition(state, { keepBuffer: false });
    state.tokens.push({
      type: TokenTypes.RawContent,
      value: state.accumulatedContent.value(),
      range: position.range,
      loc: position.loc,
      parts: createParts(state, TokenTypes.RawContent),
    });
  }

  const range: Range = [
    state.sourceCode.index() - (state.decisionBuffer.length() - 1),
    state.sourceCode.index() + 1,
  ];

  state.tokens.push({
    type: TokenTypes.CloseTag,
    value: state.decisionBuffer.value(),
    range,
    loc: state.sourceCode.getLocationOf(range),
  });

  state.accumulatedContent.clear();
  state.decisionBuffer.clear();
  state.contextParams[TokenizerContextTypes.CustomTagRawContent] = undefined;
  state.currentContext = TokenizerContextTypes.Data;
  state.sourceCode.next();
}
