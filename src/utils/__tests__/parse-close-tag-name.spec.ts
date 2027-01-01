import { parseCloseTagName } from "../parse-close-tag-name";

describe("parseCloseTagName", () => {
  it("Should return close tag name", () => {
    expect(parseCloseTagName("</div>")).toBe("div");
  });

  it("Should return close tag name when close tag has LF newline before closing caret", () => {
    const closeTag = `</div\n>`;
    expect(parseCloseTagName(closeTag)).toBe("div");
  });

  it("Should return close tag name when close tag has CRLF newline before closing caret", () => {
    const closeTag = `</div\r\n>`;
    expect(parseCloseTagName(closeTag)).toBe("div");
  });

  it.each([
    `</div id="foo">`,
    `</DIV\n  id="foo"\n  class="bar">`,
    "</div/>",
    "</div />",
    `</div/ id="foo">`,
  ])("Should ignore attributes and slash in close tag: %j", (closeTag) => {
    expect(parseCloseTagName(closeTag)).toBe("div");
  });

  it("Should not ignore the rest when the closing caret is missing", () => {
    expect(parseCloseTagName("</div\n<p>")).toBe("div\n<p");
  });

  it("Should keep a slash inside of the close tag name", () => {
    expect(parseCloseTagName("</my-{{a/b}}>")).toBe("my-{{a/b}}");
  });

  it("Should throw error", () => {
    expect(() => parseCloseTagName("<div>")).toThrow();
  });
});
