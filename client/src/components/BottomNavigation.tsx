import { useLocation } from "wouter";

interface BottomNavigationProps {
  currentPage: string;
}

export default function BottomNavigation({ currentPage }: BottomNavigationProps) {
  const [, setLocation] = useLocation();

  const navItems = [
    {
      id: "chat",
      label: "Fudio",
      icon: "fas fa-comment-dots",
      path: "/",
    },
    {
      id: "collections",
      label: "Colecciones",
      icon: "fas fa-folder-open",
      path: "/collections",
    },
    {
      id: "shopping-list",
      label: "Lista",
      icon: "fas fa-shopping-list",
      path: "/shopping-list",
    },
    {
      id: "profile",
      label: "Perfil",
      icon: "fas fa-user",
      path: "/profile",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border">
      <div className="max-w-md mx-auto px-4 py-3">
        <div className="flex items-center justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setLocation(item.path)}
              className={`flex flex-col items-center space-y-1 transition-colors ${
                currentPage === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.id}`}
            >
              <i className={`${item.icon} text-lg`}></i>
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
