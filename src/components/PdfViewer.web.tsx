import React, { useEffect } from 'react';

interface Props {
  uri: string;
  onLoad: () => void;
  onError: () => void;
}

export function PdfViewer({ uri, onLoad, onError }: Props) {
  // An iframe reports success even when the file behind it is gone.
  useEffect(() => {
    fetch(uri).catch(onError);
  }, [uri]);

  return <iframe src={uri} onLoad={onLoad} title="PDF" style={{ flex: 1, width: '100%', border: 'none' }} />;
}
