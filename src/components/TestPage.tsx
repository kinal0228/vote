import { useState, useEffect } from 'react';

export default function TestPage() {
  const [status, setStatus] = useState('Loading...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function testConnection() {
      try {
        setStatus('Testing database connection...');
        
        // Test if we can import the database functions
        const { initializeDatabase, getContestants } = await import('../lib/database-api');
        
        setStatus('Initializing database...');
        await initializeDatabase();
        
        setStatus('Fetching contestants...');
        const contestants = await getContestants();
        
        setStatus(`Success! Found ${contestants.length} contestants`);
        setError(null);
      } catch (err: any) {
        setStatus('Error occurred');
        setError(err.message);
        console.error('Database test error:', err);
      }
    }

    testConnection();
  }, []);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Database Connection Test</h1>
      <div style={{ marginBottom: '20px' }}>
        <strong>Status:</strong> {status}
      </div>
      {error && (
        <div style={{ color: 'red', marginBottom: '20px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}
      <div>
        <h2>Environment Check:</h2>
        <p>DATABASE_URL exists: {import.meta.env.VITE_DATABASE_URL ? 'Yes' : 'No'}</p>
        <p>URL length: {import.meta.env.VITE_DATABASE_URL?.length || 0}</p>
      </div>
    </div>
  );
}




