interface Window {
  mammoth: {
    convertToHtml: (options: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
  };
}