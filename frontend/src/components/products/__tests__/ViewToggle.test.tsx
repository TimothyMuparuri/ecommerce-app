import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ViewToggle from '../ViewToggle';

describe('ViewToggle', () => {
  it('renders grid and list view buttons', () => {
    const mockOnViewChange = jest.fn();
    
    render(
      <ViewToggle 
        currentView="grid" 
        onViewChange={mockOnViewChange} 
      />
    );

    expect(screen.getByTitle('Grid view')).toBeInTheDocument();
    expect(screen.getByTitle('List view')).toBeInTheDocument();
  });

  it('highlights the current view', () => {
    const mockOnViewChange = jest.fn();
    
    render(
      <ViewToggle 
        currentView="grid" 
        onViewChange={mockOnViewChange} 
      />
    );

    const gridButton = screen.getByTitle('Grid view');
    const listButton = screen.getByTitle('List view');

    expect(gridButton).toHaveClass('bg-primary-600', 'text-white');
    expect(listButton).not.toHaveClass('bg-primary-600', 'text-white');
  });

  it('calls onViewChange when buttons are clicked', () => {
    const mockOnViewChange = jest.fn();
    
    render(
      <ViewToggle 
        currentView="grid" 
        onViewChange={mockOnViewChange} 
      />
    );

    const listButton = screen.getByTitle('List view');
    fireEvent.click(listButton);

    expect(mockOnViewChange).toHaveBeenCalledWith('list');
  });
});