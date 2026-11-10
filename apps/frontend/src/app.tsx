import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Home } from "./features/home/home";
import { TabletopScene } from "./features/tabletopScene/tabletopScene";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/scene/:id" element={<TabletopScene />} />
    </Routes>
  </BrowserRouter>
);

export default App;
