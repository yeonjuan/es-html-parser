import { CLOSE_TAG_NAME_PATTERN } from "../constants";

export function parseCloseTagName(closeTagTokenContent: string): string {
  const match = closeTagTokenContent.match(CLOSE_TAG_NAME_PATTERN);

  if (match === null) {
    throw new Error(
      "Unable to parse close tag name.\n" +
        `${closeTagTokenContent} does not match pattern of closing tag.`
    );
  }

  const content = match[1].trim().toLowerCase();

  // The ">" of the end tag is missing, e.g. "</div\n<p>".
  if (content.includes("<")) {
    return content;
  }

  // An end tag can have (ignored) attributes or a slash, e.g. `</div id="foo">`.
  return content.split(/\s/, 1)[0].replace(/\/$/, "");
}
