import { AuthProvider } from './auth/AuthContext';

export function App() {
  return (
    <AuthProvider>
      <h1>Orchestrate</h1>
    </AuthProvider>
  );
}
