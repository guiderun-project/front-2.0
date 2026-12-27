import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react';

type ArtCanvasProps = {
  /** 그림 좌표계의 크기. 화면에는 이 비율을 유지한 채 style 크기로 보인다. */
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  deps?: readonly unknown[];
  style?: CSSProperties;
  className?: string;
};

const RESOLUTION = 3;

/** 장식용 벡터 그래픽. 고해상도로 그려 확대해도 선명하며 스크린리더에서는 숨긴다. */
export const ArtCanvas = ({ width, height, draw, deps = [], style, className }: ArtCanvasProps): ReactElement => {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);

  useEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(RESOLUTION, 0, 0, RESOLUTION, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawRef.current(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, ...deps]);

  return (
    <canvas
      aria-hidden="true"
      className={className}
      height={height * RESOLUTION}
      ref={ref}
      style={{ width, maxWidth: '100%', height: 'auto', ...style }}
      width={width * RESOLUTION}
    />
  );
};
