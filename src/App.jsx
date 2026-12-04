import { useEffect, useRef, useState } from 'react';
import { getAuth, onAuthChange, getViews, request, updateActive } from './api/client.js';
import { useRoute, navigate } from './lib/router.js';
import { TopBar } from './components/TopBar.jsx';
import { Auth } from './screens/Auth.jsx';
import { Home } from './screens/Home.jsx';
import { Library } from './screens/Library.jsx';
import { Details } from './screens/Details.jsx';
import { Search } from './screens/Search.jsx';
import { Settings } from './screens/Settings.jsx';
import { Player } from './screens/Player.jsx';

export default function App() {
  const [auth, setAuthState] = useState(getAuth());
  const [views, setViews] = useState([]);
  const route = useRoute();

  const [adding, setAdding] = useState(false);
  const activeKey = useRef(auth?.key);

  useEffect(
    () =>
      onAuthChange((a) => {
        setAdding(false);
        // switching to a different account starts fresh on Home
        if (activeKey.current !== a?.key) {
          activeKey.current = a?.key;
          setViews([]);
          if (a) navigate('/', { replace: true });
        }
        setAuthState(a);
      }),
    [],
  );
  useEffect(() => {
    const open = () => setAdding(true);
    window.addEventListener('manubrium:add-account', open);
    return () => window.removeEventListener('manubrium:add-account', open);
  }, []);
  useEffect(() => {
    if (!auth) return;
    getViews()
      .then((r) => setViews(r.Items || []))
      .catch(() => {});
    // keep the avatar in sync with the server profile picture
    request('/Users/Me')
      .then((u) => u && (u.PrimaryImageTag || null) !== (auth.userImageTag || null) && updateActive({ userImageTag: u.PrimaryImageTag || null }))
      .catch(() => {});
  }, [auth?.key]);

  if (!auth) return <Auth />;
  if (adding) return <Auth onCancel={() => setAdding(false)} />;
  if (route.name === 'play') return <Player key={route.id} id={route.id} query={route.query} />;

  let page;
  switch (route.name) {
    case 'library':
      page = <Library key={route.id} id={route.id} />;
      break;
    case 'item':
      page = <Details key={route.id} id={route.id} query={route.query} />;
      break;
    case 'search':
      page = <Search />;
      break;
    case 'settings':
      page = <Settings />;
      break;
    default:
      page = <Home views={views} />;
  }

  return (
    <div className="shell" key={auth.key}>
      <TopBar route={route} views={views} />
      <main className="page-scroll" key={route.key}>
        {page}
      </main>
    </div>
  );
}
