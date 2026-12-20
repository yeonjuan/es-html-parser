import { parse } from "../../parser";
import { NodeTypes } from "../../constants";

describe("comments", () => {
  test.each([
    ["<!-- a --->", " a -"],
    ["<!-- a ---->", " a --"],
    ["<!--- a --->", "- a -"],
    ["<!----->", "-"],
    ["<!------>", "--"],
  ])("%s is a closed comment", (comment, content) => {
    const { ast } = parse(`${comment}<p>after</p>`);
    const [node, p] = ast.children as any[];

    expect(ast.children).toHaveLength(2);
    expect(node.type).toBe(NodeTypes.Comment);
    expect(node.value.value).toBe(content);
    expect(node.close.value).toBe("-->");
    expect(node.range).toEqual([0, comment.length]);
    expect(p.type).toBe(NodeTypes.Tag);
    expect(p.name).toBe("p");
  });

  test("content and close keep their location", () => {
    const { ast } = parse("<!--\n a --->");
    const node = ast.children[0] as any;

    expect(node.value.range).toEqual([4, 9]);
    expect(node.value.loc).toEqual({
      start: { line: 1, column: 4 },
      end: { line: 2, column: 4 },
    });
    expect(node.close.range).toEqual([9, 12]);
    expect(node.close.loc).toEqual({
      start: { line: 2, column: 4 },
      end: { line: 2, column: 7 },
    });
  });
});
