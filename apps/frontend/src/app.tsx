import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TabletopScene } from "./features/tabletopScene/tabletopScene";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<TabletopScene />} />
    </Routes>
  </BrowserRouter>
);

export default App;
