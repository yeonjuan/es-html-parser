import { parse } from "../../parser";

describe("end tag with attributes", () => {
  test.each([`</div id="a">`, `</DIV\n  id="a"\n>`, "</div/>"])(
    "%j closes the element",
    (close) => {
      const { ast } = parse(`<div>text${close}<p>after</p>`);
      const [div, p] = ast.children as any[];

      expect(div.children).toHaveLength(1);
      expect(div.close.value).toBe(close);
      expect(div.range).toEqual([0, "<div>text".length + close.length]);
      expect(p.name).toBe("p");
    }
  );

  test("does not close an element with another name", () => {
    const { ast } = parse(`<div>a</span div>b</div>`);
    const [div] = ast.children as any[];

    expect(div.children.map(({ value }: any) => value)).toEqual(["a", "b"]);
    expect(div.close.value).toBe("</div>");
  });
});
