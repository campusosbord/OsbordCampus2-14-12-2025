
export const processLinks = (element: HTMLElement): void => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null
  );

  const textNodes: Text[] = [];
  let node;
  while (node = walker.nextNode()) {
    textNodes.push(node as Text);
  }

  textNodes.forEach(textNode => {
    const text = textNode.textContent;
    if (text && urlRegex.test(text)) {
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      let match;

      urlRegex.lastIndex = 0;
      while ((match = urlRegex.exec(text)) !== null) {
        // Add text before the URL
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }

        // Create link element
        const link = document.createElement('a');
        link.href = match[0];
        link.textContent = match[0];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        fragment.appendChild(link);

        lastIndex = match.index + match[0].length;
      }

      // Add remaining text
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }

      textNode.parentNode?.replaceChild(fragment, textNode);
    }
  });
};

export const processLinksInContainer = (container: HTMLElement): void => {
  // Ensure all links have proper attributes
  const links = container.querySelectorAll('a');
  links.forEach((link: Element) => {
    const linkElement = link as HTMLAnchorElement;
    if (!linkElement.target) {
      linkElement.target = '_blank';
      linkElement.rel = 'noopener noreferrer';
    }
  });
};
