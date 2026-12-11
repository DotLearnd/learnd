import Link from 'next/link';
import { Workbench } from '@/components/py/Workbench';

export const metadata = { title: 'Python playground', description: 'Run and debug Python in your browser.' };

const SAMPLE = `# Write some Python and press Run (or Ctrl+Enter).
# Press Debug to step through it line by line.

def count_vowels(word):
    total = 0
    for ch in word.lower():
        if ch in "aeiou":
            total += 1
    return total

name = input("Your name? ")
print("Hello,", name)
print("Vowels in your name:", count_vowels(name))
`;

export default function Page() {
  return (
    <div className="page wide">
      <nav className="crumbs small"><Link href="/code/">Python</Link> <span className="faint">/</span> <span className="muted">Playground</span></nav>
      <h1 style={{ marginBottom: 4 }}>Playground</h1>
      <p className="muted small" style={{ marginTop: 0 }}>Python 3.12 in your browser. Give input() its lines in the Input box under the editor.</p>
      <Workbench storageName="py:code:playground" starter={SAMPLE} acceptHandoff />
    </div>
  );
}
