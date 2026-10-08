import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TabletopScene } from "./pages/tabletopScene";

// import { Home } from "./pages/home";
// import { SessionTabletop } from "./pages/sessionTabletop";
// import { Tabletop } from "./pages/tabletop";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<TabletopScene />} />
      {/* <Route path="/" element={<Home />} />
      <Route path="/tabletop" element={<Tabletop />} />
      <Route path="/session/:sessionId" element={<SessionTabletop />} /> */}
    </Routes>
  </BrowserRouter>
);

export default App;
