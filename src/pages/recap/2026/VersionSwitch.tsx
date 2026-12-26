import styled from '@emotion/styled';
import { useContext, type ReactElement } from 'react';

import { color } from '@/styles/tokens';
import { RecapVersionContext, type RecapVersion } from './versionContext';

const VERSIONS: { id: RecapVersion; label: string }[] = [
  { id: '1', label: '01 버전' },
  { id: '2', label: '02 버전' },
];

export const VersionSwitch = (): ReactElement => {
  const { version, onVersion } = useContext(RecapVersionContext);

  return (
    <Group>
      <legend>화면 버전</legend>
      {VERSIONS.map(({ id, label }) => (
        <Option aria-pressed={version === id} key={id} onClick={() => onVersion(id)} type="button">
          {label}
        </Option>
      ))}
      <small>바꾸면 첫 화면부터 다시 시작해요.</small>
    </Group>
  );
};

const Group = styled.fieldset({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 8,
  margin: 0,
  padding: 0,
  border: 'none',
  '& legend': { fontWeight: 700, padding: 0, marginBottom: 6 },
  '& small': { gridColumn: '1 / -1', color: color.text.secondary },
});

const Option = styled.button({
  '&&[aria-pressed="true"]': {
    background: color.text.primary,
    color: color.bg.default,
  },
});
