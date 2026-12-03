import {BrowserRouter, Navigate, Route, Routes} from "react-router-dom";
import AppShell from "./components/AppShell";
import {ShoppingListProvider} from "./state/ShoppingListContext";
import {PantryProvider} from "./state/PantryContext";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import Nutrition from "./pages/Nutrition";
import ShoppingList from "./pages/ShoppingList";
import Pantry from "./pages/Pantry";
import Planner from "./pages/Planner";
import RecipeDetail from "./pages/RecipeDetail";

function App() {
  return (
    <PantryProvider>
      <ShoppingListProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/nutrition" element={<Nutrition />} />
              <Route path="/pantry" element={<Pantry />} />
              <Route path="/list" element={<ShoppingList />} />
              <Route path="/planner" element={<Planner />} />
              <Route path="/recipe/:id" element={<RecipeDetail />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ShoppingListProvider>
    </PantryProvider>
  );
}

export default App;
