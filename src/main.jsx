import { render } from 'solid-js/web'
import App from './App'
import GioAtlas from './components/GioAtlas'
import './print.css'

const root = document.getElementById('root')
const isAtlas = window.location.pathname.replace(/\/$/, '') === '/atlas'
render(() => isAtlas ? <GioAtlas /> : <App />, root)
