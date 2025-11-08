// Activity 4.2 - script.js
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as dat from 'lil-gui'

/**
 * Base
 */
// Debug
const gui = new dat.GUI()
const debugObject = { envMapIntensity: 1 }

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Test sphere (use a lit material so envMap/toneMapping make a difference)
 */
const testSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 32),
    new THREE.MeshStandardMaterial({ metalness: 0.0, roughness: 0.7 })
)
testSphere.position.set(-2, 0, 0)
testSphere.castShadow = true
testSphere.receiveShadow = true
scene.add(testSphere)

/**
 * Loaders
 */
const gltfLoader = new GLTFLoader()
const cubeTextureLoader = new THREE.CubeTextureLoader()
const textureLoader = new THREE.TextureLoader()

/**
 * Environment map (cube)
 * NOTE: adjust the path to match your project. Many examples use:
 * /textures/environmentMaps/0/px.jpg ... /nz.jpg
 */
const environmentMap = cubeTextureLoader.load([
  '/textures/environmentMaps/0/px.jpg',
  '/textures/environmentMaps/0/nx.jpg',
  '/textures/environmentMaps/0/py.jpg',
  '/textures/environmentMaps/0/ny.jpg',
  '/textures/environmentMaps/0/pz.jpg',
  '/textures/environmentMaps/0/nz.jpg'
])
environmentMap.encoding = THREE.sRGBEncoding
scene.background = environmentMap
scene.environment = environmentMap

debugObject.envMapIntensity = 1
gui.add(debugObject, 'envMapIntensity').min(0).max(5).step(0.001).name('envMapIntensity').onChange(updateAllMaterials)

/**
 * Update all materials helper (applies envMapIntensity and other checks)
 */
function updateAllMaterials()
{
    scene.traverse((child) =>
    {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial)
        {
            child.material.envMap = environmentMap
            child.material.envMapIntensity = debugObject.envMapIntensity
            child.material.needsUpdate = true
        }
    })
}

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.set(4, 1, - 4)
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 3)
directionalLight.position.set(5, 10, 2)
directionalLight.castShadow = true
directionalLight.shadow.camera.far = 50
directionalLight.shadow.mapSize.set(2048, 2048)
directionalLight.shadow.normalBias = 0.05
scene.add(directionalLight)

gui.add(directionalLight, 'intensity').min(0).max(10).step(0.001).name('dirLightIntensity')
gui.add(directionalLight.position, 'x').min(-10).max(10).step(0.001).name('dirLightX')
gui.add(directionalLight.position, 'y').min(-10).max(10).step(0.001).name('dirLightY')
gui.add(directionalLight.position, 'z').min(-10).max(10).step(0.001).name('dirLightZ')

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
})
renderer.physicallyCorrectLights = true
renderer.outputEncoding = THREE.sRGBEncoding
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.0
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

// Tone mapping GUI
gui.add(renderer, 'toneMappingExposure').min(0).max(5).step(0.01).name('exposure')
const toneMappingOptions = {
  'NoToneMapping': THREE.NoToneMapping,
  'LinearToneMapping': THREE.LinearToneMapping,
  'ReinhardToneMapping': THREE.ReinhardToneMapping,
  'ACESFilmicToneMapping': THREE.ACESFilmicToneMapping
}
gui.add(renderer, 'toneMapping', toneMappingOptions).name('toneMapping').onChange(() => updateAllMaterials())

/**
 * Floor (so shadows show)
 */
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 1 })
)
floor.rotation.x = -Math.PI * 0.5
floor.position.y = -1.5
floor.receiveShadow = true
scene.add(floor)

/**
 * Models - FlightHelmet (per Activity 4.2)
 * Put the FlightHelmet model in: /models/FlightHelmet/glTF/FlightHelmet.gltf
 */
gltfLoader.load(
  '/models/FlightHelmet/glTF/FlightHelmet.gltf',
  (gltf) =>
  {
    const model = gltf.scene
    // Scale & position adjustments (the lesson uses larger scaling)
    model.scale.set(10, 10, 10)
    model.position.set(0, -1.5, 0)
    model.rotation.y = Math.PI * 0.5

    model.traverse((child) =>
    {
        if (child instanceof THREE.Mesh)
        {
            child.castShadow = true
            child.receiveShadow = true
        }
    })

    scene.add(model)
    // Ensure materials pick up environment map / intensity
    updateAllMaterials()

    // Optional GUI control for model rotation
    gui.add(model.rotation, 'y', -Math.PI, Math.PI, 0.001).name('helmetRotationY')
  },
  undefined,
  (error) =>
  {
    console.error('Error loading FlightHelmet:', error)
  }
)

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()
