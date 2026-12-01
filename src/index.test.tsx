import "@testing-library/jest-dom";
import { cleanup, fireEvent, render } from "@testing-library/react";

import * as React from "react";

import { SeqViz } from ".";
import demoPart from "./demoPart";

const props = {
  annotations: [
    {
      end: 10,
      name: "ann_1",
      start: 0,
    },
  ],
  name: "test_part",
  seq: "ATGGTAGTTAGATAGGGATACCGATAGACTTGAGAGATACCGCATCTATTTACGACCAGCGAGCAG",
  testSize: { height: 900, width: 800 },
};

describe("SeqViz rendering (React)", () => {
  afterEach(() => cleanup());

  it("renders", () => {
    const { getAllByTestId } = render(<SeqViz {...props} />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-container")).toHaveLength(1);

    // renders full sequence
    const seqs = getAllByTestId("la-vz-seq");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq).toEqual(props.seq);
  });

  it("renders with linear viewer only", () => {
    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} viewer="linear" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    expect(getByTestId("la-vz-viewer-linear")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-linear")).toHaveLength(1);
  });

  it("renders with circular viewer only", () => {
    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} viewer="circular" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    expect(getByTestId("la-vz-viewer-circular")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-circular")).toHaveLength(1);
  });

  describe.each([
    ["cuts both strands", { fcut: 1, rcut: 5 }, { bottom: 1, connector: 1, top: 1 }],
    ["nicks the top strand", { fcut: 1 }, { bottom: 0, connector: 0, top: 1 }],
    ["nicks the bottom strand", { rcut: 5 }, { bottom: 1, connector: 0, top: 0 }],
    ["does not cut", {}, { bottom: 0, connector: 0, top: 0 }],
  ])("enzyme that %s", (_, cuts, expectedLines) => {
    const enzymeProps = () => ({
      ...props,
      enzymes: [{ name: "enz", rseq: "CGCATC", ...cuts }],
      testSize: { height: 900, width: 800 },
    });
    const expectedLineCount = expectedLines.top + expectedLines.connector + expectedLines.bottom;

    it("renders its cut lines and label in the linear viewer", () => {
      const { container } = render(<SeqViz {...enzymeProps()} viewer="linear" />);
      expect(container.querySelectorAll(".la-vz-cut-site-highlight")).toHaveLength(1);
      expect(container.querySelectorAll("path.la-vz-cut-site")).toHaveLength(expectedLineCount);
      expect(container.querySelectorAll(".la-vz-cut-site-text")).toHaveLength(1);
      container.querySelectorAll("path.la-vz-cut-site").forEach(line => {
        expect(line.getAttribute("d")).not.toContain("NaN");
      });
    });

    it("renders its cut lines in the circular viewer", () => {
      const { container } = render(<SeqViz {...enzymeProps()} viewer="circular" />);
      const cutSiteRecognitionArc = 1;
      const paths = container.querySelectorAll(".la-vz-circular-cutsites path");
      expect(paths).toHaveLength(cutSiteRecognitionArc + expectedLineCount);
      paths.forEach(path => {
        expect(path.getAttribute("d")).not.toContain("NaN");
      });
    });
  });

  it("renders with Genbank file string input", async () => {
    const { getAllByTestId } = render(<SeqViz {...props} file={demoPart} />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-container")).toHaveLength(1);

    // Verify the file's sequence is rendered.
    // The linear viewer will cut off the end, this is just the prefix

    const seqs = getAllByTestId("la-vz-seq");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq).toContain("ttgacagcta");
  });

  it("renders with an Amino Acid sequence", () => {
    const aaSeq =
      "MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDFFKSAMPEGYVQERTIFFKDDGDNHYLSTQSALSKDPNEKRDHMVLLEFVTAAGITHGMDELYK*";

    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} seq={aaSeq} viewer="linear" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getByTestId("la-vz-viewer-linear")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-linear")).toHaveLength(1);

    const seqs = getAllByTestId("la-vz-linear-aa-translation");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq.length).toBeGreaterThan(0);
    expect(aaSeq).toContain(seq);
  });

  it("renders with an externally set Selection prop", () => {
    const { getAllByTestId } = render(
      <SeqViz
        {...props}
        selection={{ end: 15, start: 1 }}
        seq="MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDRAEVK"
        viewer="linear"
      />,
    );
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-selection-block")).toBeTruthy();
    expect(getAllByTestId("la-vz-selection-edge")).toHaveLength(1);
  });

  // https://github.com/Lattice-Automation/seqviz/issues/203
  it("renders a distinct compSeq", () => {
    const seq = "ATGC";
    const compSeq = "00TA";

    const { getAllByTestId } = render(
      <SeqViz {...props} compSeq={compSeq} selection={{ end: 15, start: 1 }} seq={seq} viewer="linear" />,
    );
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    const seqValue = getAllByTestId("la-vz-seq")
      .map(s => s.textContent)
      .join("");
    const compSeqValue = getAllByTestId("la-vz-comp-seq")
      .map(s => s.textContent)
      .join("");

    expect(seqValue).toEqual(seq);
    expect(compSeqValue).toEqual(compSeq);
  });

  describe("highlights", () => {
    const highlights = [
      { end: 10, start: 5 },
      { direction: 1 as const, end: 20, start: 15 },
      { direction: -1 as const, end: 30, start: 25 },
    ];
    const renderHighlights = (extraProps = {}) =>
      render(
        <SeqViz
          {...{ ...props, highlights, testSize: { height: 900, width: 800 }, viewer: "linear" as const, ...extraProps }}
        />,
      );
    const rowsOf = (container: HTMLElement, id: string) =>
      Array.from(
        new Set(Array.from(container.querySelectorAll(`rect[id="${id}"]`), r => Number(r.getAttribute("y")))),
      ).sort((a, b) => a - b);

    it("highlights both strands without a direction, and only the given strand with one", () => {
      const { container } = renderHighlights();
      const [top, bottom] = rowsOf(container, "highlight-0-5-10");

      expect(top).toBeLessThan(bottom);
      expect(rowsOf(container, "highlight-1-15-20")).toEqual([top]);
      expect(rowsOf(container, "highlight-2-25-30")).toEqual([bottom]);
    });

    it("selects a bottom strand highlight in reverse, like other reverse strand elements", () => {
      const onSelection = jest.fn();
      const { container } = renderHighlights({ onSelection });

      fireEvent.mouseDown(container.querySelector('rect[id="highlight-2-25-30"]') as Element);

      expect(onSelection).toHaveBeenLastCalledWith(
        expect.objectContaining({ clockwise: false, end: 25, start: 30, type: "HIGHLIGHT" }),
      );
    });
  });

  describe("annotation placement", () => {
    const renderPlacement = (placement?: "above" | "below") => {
      const { container } = render(
        <SeqViz
          {...{
            ...props,
            annotations: [{ end: 30, name: "ann", placement, start: 10 }],
            testSize: { height: 900, width: 800 },
            viewer: "linear" as const,
          }}
        />,
      );
      const translateY = (element: Element | null | undefined) =>
        Number(/translate\(-?[\d.]+, (-?[\d.]+)\)/.exec(element?.getAttribute("transform") || "")?.[1]);
      const annotationRow = container.querySelector(".la-vz-linear-annotation-row");
      const annotationBoxTop =
        translateY(annotationRow) + translateY(container.querySelector(".la-vz-annotation")?.parentElement);
      const rendered = {
        annotationBoxBottom: annotationBoxTop + Number(annotationRow?.getAttribute("height")),
        annotationBoxTop,
        compBaselineY: translateY(container.querySelector('[data-testid="la-vz-comp-seq"]')),
        seqBaselineY: translateY(container.querySelector('[data-testid="la-vz-seq"]')),
      };
      cleanup();
      return rendered;
    };

    it("renders annotations below the sequence by default and with placement below", () => {
      [undefined, "below" as const].forEach(placement => {
        const { annotationBoxTop, compBaselineY } = renderPlacement(placement);
        expect(annotationBoxTop).toBeGreaterThan(compBaselineY);
      });
    });

    it("renders annotations above the top strand as far from it as below annotations are from the bottom strand", () => {
      const above = renderPlacement("above");
      const below = renderPlacement("below");
      const lineHeight = above.compBaselineY - above.seqBaselineY;
      const topStrandLetterTop = above.seqBaselineY - lineHeight / 2;

      expect(above.annotationBoxBottom).toBeLessThan(topStrandLetterTop);
      expect(topStrandLetterTop - above.annotationBoxBottom).toBeCloseTo(below.annotationBoxTop - below.compBaselineY);
    });
  });

  it("re-renders a named empty sequence without an update loop", () => {
    const { container, rerender } = render(<SeqViz name="draft" seq="" viewer="linear" />);
    rerender(<SeqViz name="draft" seq="" viewer="linear" />);
    expect(container.querySelector(".la-vz-seqviz")).toBeTruthy();
  });

  it("re-renders an empty non-DNA sequence without an update loop", () => {
    const { container, rerender } = render(<SeqViz seq="" seqType="rna" viewer="linear" />);
    rerender(<SeqViz seq="" seqType="rna" viewer="linear" />);
    expect(container.querySelector(".la-vz-seqviz")).toBeTruthy();
  });
});
