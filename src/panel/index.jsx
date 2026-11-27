// Minimal diagnostic panel — static text only, no hooks/invoke.
import ForgeReconciler, { Text } from '@forge/react';

const App = () => {
  return <Text>TriageLens minimal panel OK</Text>;
};

ForgeReconciler.render(<App />);
