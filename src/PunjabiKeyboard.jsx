import React from 'react';

const layout = [
  ['ੳ', 'ਅ', 'ੲ', 'ਸ', 'ਹ'],
  ['ਕ', 'ਖ', 'ਗ', 'ਘ', 'ਙ'],
  ['ਚ', 'ਛ', 'ਜ', 'ਝ', 'ਞ'],
  ['ਟ', 'ਠ', 'ਡ', 'ਢ', 'ਣ'],
  ['ਤ', 'ਥ', 'ਦ', 'ਧ', 'ਨ'],
  ['ਪ', 'ਫ', 'ਬ', 'ਭ', 'ਮ'],
  ['ਯ', 'ਰ', 'ਲ', 'ਵ', 'ੜ'],
  ['ਾ', 'ਿ', 'ੀ', 'ੁ', 'ੂ', 'ੇ', 'ੈ', 'ੋ', 'ੌ', 'ੰ', 'ੱ', 'ਂ'],
];

function PunjabiKeyboard({ onKeyPress, onBackspace }) {
  return (
    <div
      style={{
        background: 'linear-gradient(145deg, #161616, #111)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px',
        padding: '14px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
      }}
    >
      {layout.map((row, rowIndex) => (
        <div key={`row-${rowIndex}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
          {row.map((char) => (
            <button
              key={char}
              type="button"
              onClick={() => onKeyPress(char)}
              style={{
                flex: '1 1 44px',
                minHeight: '44px',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                backgroundColor: '#222',
                color: '#f5f5f5',
                fontSize: '20px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, background-color 0.15s ease',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.backgroundColor = '#2a2a2a';
                event.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.backgroundColor = '#222';
                event.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              {char}
            </button>
          ))}
        </div>
      ))}

      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
        <button
          type="button"
          onClick={() => onKeyPress(' ')}
          style={{
            flex: '1',
            minHeight: '44px',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '8px',
            backgroundColor: '#2b4d6f',
            color: '#fff',
            fontSize: '15px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          Space
        </button>
        <button
          type="button"
          onClick={onBackspace}
          style={{
            minWidth: '96px',
            minHeight: '44px',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '8px',
            backgroundColor: '#7c2d12',
            color: '#fff',
            fontSize: '15px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          Backspace
        </button>
      </div>
    </div>
  );
}

export default PunjabiKeyboard;
