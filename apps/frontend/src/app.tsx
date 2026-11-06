import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TabletopScene } from "./pages/tabletopScene";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<TabletopScene />} />
    </Routes>
  </BrowserRouter>
);

export default App;
