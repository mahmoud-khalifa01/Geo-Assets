import { useState } from 'react';

function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="app">
      <header>
        <h1 data-testid="app-title">GeoAssets POC</h1>
      </header>
      <main>
        <p>عدد الأصول: {count}</p>
        <button onClick={() => setCount((c) => c + 1)}>زيادة</button>
      </main>
    </div>
  );
}

export default App;
