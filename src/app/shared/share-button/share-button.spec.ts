import { TestBed } from '@angular/core/testing';
import { ShareButton } from './share-button';

function render() {
  const fixture = TestBed.createComponent(ShareButton);
  fixture.componentRef.setInput('text', 'Outlastle Rig');
  return fixture;
}

describe('ShareButton', () => {
  it('copies the text and says so', async () => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (t: string) => {
          copied = t;
        },
      },
    });
    const fixture = render();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(copied).toBe('Outlastle Rig');
    expect(fixture.nativeElement.textContent).toContain('Copied!');
  });

  it('shows the text to copy by hand when the clipboard is blocked', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('blocked');
        },
      },
    });
    const fixture = render();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('textarea').value).toBe('Outlastle Rig');
  });
});
