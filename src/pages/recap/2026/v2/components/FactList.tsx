import styled from '@emotion/styled';
import type { ReactElement, ReactNode } from 'react';

import { RECAP_COLOR, RECAP_FONT } from '../palette';

/** '항목 — 값' 만 보여주는 단순한 목록. 그래프·달력 대신 글로 읽히게 한다. */
export const FactList = ({ items }: { items: { label: string; value: ReactNode }[] }): ReactElement => (
  <List>
    {items.map(({ label, value }) => (
      <li key={label}>
        <span>{label}</span>
        <b>{value}</b>
      </li>
    ))}
  </List>
);

const List = styled.ul(({ theme }) => ({
  width: '100%',
  boxSizing: 'border-box',
  margin: 0,
  padding: `${theme.spacing.s} ${theme.spacing.lg}`,
  listStyle: 'none',
  border: `1px solid ${RECAP_COLOR.line}`,
  borderRadius: theme.radius.xl,
  background: RECAP_COLOR.white,
  color: RECAP_COLOR.ink,
  fontFamily: RECAP_FONT,
  '& li': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.lg,
    minHeight: theme.pxToRem(44),
    fontSize: theme.pxToRem(15),
    fontWeight: 700,
    textAlign: 'left',
    wordBreak: 'keep-all',
  },
  // 항목명은 값보다 한 단계 얇게
  '& li > span': { fontWeight: 500 },
  '& li + li': { borderTop: `1px solid ${RECAP_COLOR.line}` },
  '& b': { fontFamily: RECAP_FONT, fontSize: theme.pxToRem(18), textAlign: 'right' },
}));
