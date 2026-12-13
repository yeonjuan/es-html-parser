import { parse } from "../../parser";

const getAttributes = (html: string) => {
  const { ast } = parse(html);
  const tag = ast.children[0] as any;
  return tag.attributes.map((attr: any) => [attr.key.value, attr.value?.value]);
};

describe("unquoted attribute values", () => {
  test("value can start with a slash", () => {
    expect(getAttributes("<a href=/x/y>t</a>")).toEqual([["href", "/x/y"]]);
  });

  test("value can contain a slash", () => {
    expect(getAttributes("<a href=a/b.html title=t>t</a>")).toEqual([
      ["href", "a/b.html"],
      ["title", "t"],
    ]);
  });

  test("open tag end is not changed", () => {
    const { ast } = parse("<a href=a/b>t</a>");
    const tag = ast.children[0] as any;
    expect(tag.attributes[0].value.range).toEqual([8, 11]);
    expect(tag.openEnd.value).toBe(">");
    expect(tag.openEnd.range).toEqual([11, 12]);
  });

  test("a slash after a space still closes the tag", () => {
    const { ast } = parse("<img src=a.png />");
    const tag = ast.children[0] as any;
    expect(tag.attributes[0].value.value).toBe("a.png");
    expect(tag.openEnd.value).toBe("/>");
    expect(tag.selfClosing).toBe(true);
  });
});
