// frontend\src\views\LoginView.tsx
import { LoginForm } from "../forms/LoginForm";
import { useLocation } from "react-router-dom";
import { useConfig } from "../core/context/ConfigContext";

export const LoginView = () => {
  const { FRONTEND_PATHS, DEFAULT_INFO } = useConfig();
  const location = useLocation();

  const routeSuccess = location.state?.from || FRONTEND_PATHS.find(p => p.name === "home") || "/";
  const routeFailed = "/error/401/login-failed";

  return (
    <div className="login-view">
      <div className="grid-content">
        <div className="splash-screen">
          <div className="app-info">
            <div className="top-info">
              
            </div>
            <div className="bottom-info">
              
            </div>
          </div>
        </div>
        <div className="login-screen">
          <div className="login-content full-size">
            <header className="app-info">
              {DEFAULT_INFO.appDisplay}
            </header>
            <LoginForm 
              routes={{
                success: routeSuccess,
                failed: routeFailed,
              }}
            />
            <footer className="app-info">
              <span>{`${DEFAULT_INFO.appName}${DEFAULT_INFO?.appVersion ? ` v${DEFAULT_INFO.appVersion}` : ""}${DEFAULT_INFO?.appCopyright ? ` @${DEFAULT_INFO.appCopyright}` : ""}`}</span>
            </footer>
          </div>  
        </div>
      </div>
    </div>
  )
}


// export const LoginView: React.FC = () => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   const { FRONTEND_PATHS } = useConfig();
//   const { login, isLoading } = useAuth();

//   const from = location.state?.from || FRONTEND_PATHS.find(p => p.name === "home") || "/";

//   const [username, setUsername] = useState('');
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState<string | null>(null)

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     console.log('Handle Submit');
//     setError(null);
//     // await login({username, password});
//     try {
//       await login({username, password});
//       console.log("from", from);
//       navigate(from, { replace: true })
//     } catch {
//       setError("Credenciales invalidas o error de servidor");
//     }
    
//   }

//   return (
//     <div className="w-full bg-gray-200">
//       <div className=''>
//         {/* Title Layout */}
//         <div className='py-10 w-full flex justify-center items-center '>
//           <h1 className='text-2xl'>
//             KS Appointments
//           </h1>
//         </div>
//         {/* Login Layout */}
//         <div className='p-4 min-h-screen flex items-center justify-center'>
//           <div className="w-full md:max-w-md min-h-[80vh] md:min-h-auto p-8 bg-white rounded-lg shadow-md">
//             <div className='space-y-6'>
//               <h2 className="">Iniciar Sesión</h2>
                      
//               <form className="space-y-4" onSubmit={handleSubmit}>
//                 <div>
//                   <label htmlFor="username" className="block text-sm font-medium text-gray-700">Usuario</label>
//                   <input
//                     id="username"
//                     type="text"
//                     required
//                     value={username}
//                     onChange={(e) => setUsername(e.target.value)}
//                     className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
//                   />
//                 </div>
//                 <div>
//                   <label htmlFor="password" className="block text-sm font-medium text-gray-700">Contraseña</label>
//                   <input
//                     id="password"
//                     type="password"
//                     required
//                     value={password}
//                     onChange={(e) => setPassword(e.target.value)}
//                     className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
//                   />
//                 </div>

//                 {error && <p className="text-sm font-medium text-red-600">{error}</p>}

//                   <button type="submit" className="w-full bg-blue-600  py-2 rounded hover:bg-blue-700 transition disabled:bg-blue-300">
//                     {isLoading ? "Cargando.." : "Acceder al Sistema"}
//                   </button>
//               </form>


//             </div>
//           </div>


//         </div>
//       </div>
//     </div>
//   );
// };