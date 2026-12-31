import { parse } from "../../parser";
import { NodeTypes } from "../../constants";

describe("less-than signs in text", () => {
  test("a literal < before the closing tag keeps the buttons separate", () => {
    const { ast } = parse(
      '<button type="button"><</button><button type="button">></button>'
    );

    expect(ast.children).toMatchObject([
      {
        name: "button",
        children: [{ type: NodeTypes.Text, value: "<", range: [22, 23] }],
        close: { value: "</button>", range: [23, 32] },
      },
      { name: "button", children: [{ type: NodeTypes.Text, value: ">" }] },
    ]);
  });

  test.each(["a <", "<<", "<<<", "a < b <"])(
    "the opening tag after %j is still a tag",
    (text) => {
      const { ast } = parse(`<p>${text}<span>b</span></p>`);
      expect(ast.children[0]).toMatchObject({
        children: [
          { type: NodeTypes.Text, value: text, range: [3, 3 + text.length] },
          { name: "span", children: [{ value: "b" }] },
        ],
        close: { value: "</p>" },
      });
    }
  );

  test.each(["1<2", "1<<2", "a<_b", "a<<_b"])(
    "%j is text because a tag name starts with a letter",
    (text) => {
      const { ast } = parse(`<p>${text}</p><b>x</b>`);
      expect(ast.children).toMatchObject([
        {
          name: "p",
          children: [
            { type: NodeTypes.Text, value: text, range: [3, 3 + text.length] },
          ],
          close: { value: "</p>" },
        },
        { name: "b", children: [{ type: NodeTypes.Text, value: "x" }] },
      ]);
    }
  );

  test.each(["<", "a<", "<!", "<!-", "<!DOCTYP", "<<<"])(
    "the text token and node include %j through the end of input",
    (html) => {
      const { ast, tokens } = parse(html);
      const text = {
        value: html,
        range: [0, html.length],
        loc: {
          start: { line: 1, column: 0 },
          end: { line: 1, column: html.length },
        },
      };
      expect(tokens).toMatchObject([text]);
      expect(ast.children).toMatchObject([{ type: NodeTypes.Text, ...text }]);
    }
  );

  test("the last line includes the pending characters", () => {
    const { ast } = parse("<p>abc</p>\r\ntext <!");
    expect(ast.children[1]).toMatchObject({
      value: "\r\ntext <!",
      range: [10, 19],
      loc: { start: { line: 1, column: 10 }, end: { line: 2, column: 7 } },
    });
  });

  test.each(["x", "x<"])("comments and doctypes after %j", (text) => {
    const { ast } = parse(`${text}<!--c-->${text}<!DOCTYPE html>`);
    expect(ast.children).toMatchObject([
      { type: NodeTypes.Text, value: text },
      { type: NodeTypes.Comment, value: { value: "c" } },
      { type: NodeTypes.Text, value: text },
      { type: NodeTypes.Doctype, open: { value: "<!DOCTYPE" } },
    ]);
  });

  test("a template containing << is kept as a single part", () => {
    const { ast } = parse("<<span>", { templateInfos: [[0, 2]] });
    expect(ast.children).toMatchObject([
      {
        value: "<<span>",
        parts: [
          { type: NodeTypes.Template, value: "<<", range: [0, 2] },
          { type: NodeTypes.Part, value: "span>", range: [2, 7] },
        ],
      },
    ]);
  });

  test.each(["", "<i></i>"])("template parts before %j", (suffix) => {
    const { ast } = parse(`{{x}}<${suffix}`, { templateInfos: [[0, 5]] });
    expect(ast.children[0]).toMatchObject({
      value: "{{x}}<",
      parts: [
        { type: NodeTypes.Template, value: "{{x}}", range: [0, 5] },
        { type: NodeTypes.Part, value: "<", range: [5, 6] },
      ],
    });
  });
});
