import { AppProviders } from './app/providers';
import { AppLayout } from './app/AppLayout';

export default function App() {
  return (
    <AppProviders>
      <AppLayout />
    </AppProviders>
  );
}
