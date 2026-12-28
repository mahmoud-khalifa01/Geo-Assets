import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App smoke test', () => {
  it('renders app title', () => {
    render(<App />);
    expect(screen.getByTestId('app-title')).toHaveTextContent('GeoAssets POC');
  });
});
