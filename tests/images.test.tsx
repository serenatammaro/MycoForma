import React from 'react';
import { render } from '@testing-library/react-native';
import { OptionalImages, resolveImages } from '../components/OptionalImages';
import type { ImageMetadata } from '../types/key';

const meta: ImageMetadata = {
  id: 'img1',
  asset: 'foto-1',
  alt: { it: 'Testo alternativo' },
  caption: { it: 'Didascalia' },
  author: 'Autore',
  licence: 'CC BY 4.0',
  status: 'draft',
};

describe('optional images', () => {
  it('resolves nothing when no ids, no catalogue or no bundled asset', () => {
    expect(resolveImages(undefined, [meta], { 'foto-1': 1 })).toEqual([]);
    expect(resolveImages(['img1'], undefined, { 'foto-1': 1 })).toEqual([]);
    expect(resolveImages(['img1'], [meta], {})).toEqual([]);
    expect(resolveImages(['missing'], [meta], { 'foto-1': 1 })).toEqual([]);
  });

  it('renders no container or placeholder when images are missing', async () => {
    const { queryByTestId, toJSON } = await render(<OptionalImages ids={['img1']} catalogue={[meta]} assets={{}} />);
    expect(queryByTestId('optional-images')).toBeNull();
    expect(toJSON()).toBeNull();
  });

  it('renders the image with alt text and credits when the asset exists', async () => {
    const { getByTestId, getByLabelText, getByText } = await render(<OptionalImages ids={['img1']} catalogue={[meta]} assets={{ 'foto-1': 1 }} />);
    expect(getByTestId('optional-images')).toBeTruthy();
    expect(getByLabelText('Testo alternativo')).toBeTruthy();
    expect(getByText(/CC BY 4.0/)).toBeTruthy();
  });
});
