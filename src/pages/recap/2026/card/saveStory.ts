// 카카오톡과 Android WebView는 download 속성이 있어도 기기 다운로드 관리자가
// 페이지 안에서 만든 blob: 주소를 읽을 수 없다. data: 주소도 다운로드 링크로 쓰지 않는다.
export const needsStoryPreview = (userAgent: string, isWebview: boolean, supportsDownload: boolean) =>
  isWebview || !supportsDownload || /KAKAOTALK|Android.*\bwv\b/i.test(userAgent);

export const readStoryImage = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const downloadStory = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // 브라우저가 비동기로 파일을 읽을 시간을 준다.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
};
