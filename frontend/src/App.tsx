import { useConfig } from './core/context/ConfigContext'
import { AppRouter } from './AppRouter'

function App() {
  const config = useConfig()

  return (
    <>
      <div>
        {config && (
          <>
          {/* <p>BASE APP: {config.BASE_APP}</p>
          <p>BASE APP: {config.BASE_URL}</p> */}
          <AppRouter />
          </>
        )}
      </div>

    </>
  )
}

export default App
