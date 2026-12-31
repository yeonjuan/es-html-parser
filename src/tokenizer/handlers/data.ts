import { TokenizerContextTypes, TokenTypes } from "../../constants";
import { calculateTokenPosition, createParts } from "../../utils";
import { Range, AnyToken, TokenizerState } from "../../types";
import { Chars, CharsType } from "../chars";
import { CharsBuffer } from "../chars-buffer";

const COMMENT_START = "<!--";
const OPEN_TAG_START_PATTERN = /^<[a-zA-Z]/;

export function parse(chars: CharsBuffer, state: TokenizerState) {
  const value = chars.value();
  if (OPEN_TAG_START_PATTERN.test(value)) {
    return parseOpeningCornerBraceWithText(state);
  }

  if (value === "</") {
    return parseOpeningCornerBraceWithSlash(state);
  }

  if (value === "<" || value === "<!" || value === "<!-") {
    state.sourceCode.next();
    return;
  }

  if (value === "<<" && !chars.hasTemplate()) {
    // In "<<span>" only the first "<" is text. Reconsume the second "<".
    const index = state.sourceCode.index();
    state.accumulatedContent.concat(
      new Chars(CharsType.HTML, "<", [index - 1, index])
    );
    state.decisionBuffer.clear();
    return;
  }

  if (value === COMMENT_START) {
    return parseCommentOpen(state);
  }

  if (isIncompleteDoctype(value)) {
    state.sourceCode.next();
    return;
  }

  if (value.toUpperCase() === "<!DOCTYPE") {
    return parseDoctypeOpen(state);
  }

  appendBufferToText(state);
  state.sourceCode.next();
}

function appendBufferToText(state: TokenizerState) {
  state.accumulatedContent.concatBuffer(state.decisionBuffer);
  state.decisionBuffer.clear();
}

export function handleContentEnd(state: TokenizerState) {
  appendBufferToText(state);
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state));
  }
}

function generateTextToken(state: TokenizerState): AnyToken {
  const position = calculateTokenPosition(state, { keepBuffer: false });
  return {
    type: TokenTypes.Text,
    value: state.accumulatedContent.value(),
    range: position.range,
    loc: position.loc,
    parts: createParts(state, TokenTypes.Text),
  };
}

function parseOpeningCornerBraceWithText(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state));
  }
  state.accumulatedContent.replace(state.decisionBuffer);
  state.decisionBuffer.clear();
  state.currentContext = TokenizerContextTypes.OpenTagStart;
  state.sourceCode.next();
}

function parseOpeningCornerBraceWithSlash(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state));
  }
  state.accumulatedContent.replace(state.decisionBuffer);
  state.decisionBuffer.clear();
  state.currentContext = TokenizerContextTypes.CloseTag;
  state.sourceCode.next();
}

function isIncompleteDoctype(chars: string) {
  const charsUpperCase = chars.toUpperCase();

  return (
    charsUpperCase === "<!" ||
    charsUpperCase === "<!D" ||
    charsUpperCase === "<!DO" ||
    charsUpperCase === "<!DOC" ||
    charsUpperCase === "<!DOCT" ||
    charsUpperCase === "<!DOCTY" ||
    charsUpperCase === "<!DOCTYP"
  );
}

function parseCommentOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state));
  }

  const range: Range = [
    state.sourceCode.index() - (COMMENT_START.length - 1),
    state.sourceCode.index() + 1,
  ];

  state.tokens.push({
    type: TokenTypes.CommentOpen,
    value: state.decisionBuffer.value(),
    range: range,
    loc: state.sourceCode.getLocationOf(range),
  });

  state.accumulatedContent.clear();
  state.decisionBuffer.clear();
  state.currentContext = TokenizerContextTypes.CommentContent;
  state.sourceCode.next();
}

function parseDoctypeOpen(state: TokenizerState) {
  if (state.accumulatedContent.length() !== 0) {
    state.tokens.push(generateTextToken(state));
  }

  state.accumulatedContent.replace(state.decisionBuffer);
  state.decisionBuffer.clear();
  state.currentContext = TokenizerContextTypes.DoctypeOpen;
  state.sourceCode.next();
}
