function isHeading(node, depth, title) {
  return node?.type === "heading" && node.depth === depth && node.children[0]?.value === title;
}

function readCitation(item, type, file) {
  const [byline, venue, date, link] = item.children[0]?.children ?? [];
  const citation = byline?.value?.match(/^(.+?) ["“](.+?)\.?["”](?: In)?\s*$/);
  const year = date?.value?.match(/, (\d{4})\. DOI: $/)?.[1];
  const doi = link?.url?.match(/^https:\/\/doi\.org\/(10\.\d+\/\S+)$/)?.[1];
  const venueName = venue?.type === "emphasis" && venue.children[0]?.value;

  if (!citation || !venueName || !year || !doi || link.children[0]?.value !== doi) {
    file.fail("Expected a publication citation with authors, quoted title, italicized venue, year, and DOI link", item);
  }

  return { authors: citation[1], title: citation[2], venue: venueName, year, type, doi };
}

export default function remarkCvPublications() {
  return (tree, file) => {
    const start = tree.children.findIndex((node) => isHeading(node, 2, "Research Publications"));
    if (start === -1) return;

    const end = tree.children.findIndex((node, index) => index > start && node.type === "heading" && node.depth <= 2);
    const section = tree.children.slice(start + 1, end === -1 ? undefined : end);
    const publications = [
      ["Journal Articles", "journal"],
      ["Books and Chapters", "chapter"]
    ].flatMap(([heading, type]) => {
      const headingIndex = section.findIndex((node) => isHeading(node, 3, heading));
      const list = section[headingIndex + 1];
      if (headingIndex === -1 || list?.type !== "list" || !list.ordered) {
        file.fail(`Expected an ordered citation list under ${heading}`, tree.children[start]);
      }
      return list.children.map((item) => readCitation(item, type, file));
    });

    const dois = new Set(publications.map(({ doi }) => doi.toLowerCase()));
    if (dois.size !== publications.length) {
      file.fail("Research Publications contains duplicate DOIs", tree.children[start]);
    }

    file.data.astro.frontmatter.publications = publications;
  };
}
