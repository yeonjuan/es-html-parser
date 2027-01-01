import { parse } from "../../parser";
import { NodeTypes } from "../../constants";

const parseElement = (name: string, content: string, close = `</${name}>`) => {
  const { ast, tokens } = parse(`<${name}>${content}${close}<p>after</p>`, {
    rawContentTags: ["markdown"],
  });
  const [element, p] = ast.children as any[];
  const contentNode =
    element.type === NodeTypes.Tag ? element.children[0] : element.value;

  return { element, contentNode, p, tokens };
};

describe("end tag of raw text", () => {
  describe.each(["script", "style", "textarea", "title", "markdown"])(
    "<%s>",
    (name) => {
      test.each([
        "a </ b",
        'a "</" b',
        "a.replace(/</g, b);",
        "a </b",
        "a <",
        "a <<",
        "a </",
        `a </${name}`,
        `a </${name}s`,
        `a </${name}s> b`,
        `a </${name} id="a" `,
      ])("content %j ends at the end tag", (content) => {
        const { element, contentNode, p } = parseElement(name, content);
        const start = `<${name}>`.length;
        const end = start + content.length;

        expect(contentNode.value).toBe(content);
        expect(contentNode.range).toEqual([start, end]);
        expect(element.close.value).toBe(`</${name}>`);
        expect(element.close.range).toEqual([end, end + `</${name}>`.length]);
        expect(p.name).toBe("p");
      });

      test("end tag can have upper case letters and trailing whitespace", () => {
        const close = `</${name.toUpperCase()} \n>`;
        const { element, contentNode, p } = parseElement(name, "a <", close);

        expect(contentNode.value).toBe("a <");
        expect(element.close.value).toBe(close);
        expect(p.name).toBe("p");
      });

      test.each([
        `</${name} type="text/plain">`,
        `</${name}\n  id="a"\n  class="b"\n>`,
        `</${name}/>`,
      ])("end tag can have attributes or a slash: %j", (close) => {
        const { element, contentNode, p } = parseElement(name, "a", close);

        expect(contentNode.value).toBe("a");
        expect(element.close.value).toBe(close);
        expect(element.range[1]).toBe(p.range[0]);
        expect(p.name).toBe("p");
      });
    }
  );

  test("template before the end tag stays in the content", () => {
    const html = "<script>a </{{ b }}<</script>";
    const { ast } = parse(html, { templateInfos: [[12, 19]] });
    const script = ast.children[0] as any;

    expect(script.value.value).toBe("a </{{ b }}<");
    expect(
      script.value.parts.map(({ type, value, range }: any) => ({
        type,
        value,
        range,
      }))
    ).toEqual([
      { type: "Part", value: "a </", range: [8, 12] },
      { type: "Template", value: "{{ b }}", range: [12, 19] },
      { type: "Part", value: "<", range: [19, 20] },
    ]);
    expect(script.close.value).toBe("</script>");
  });
});
