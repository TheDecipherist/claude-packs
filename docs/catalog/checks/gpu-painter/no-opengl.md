<!-- written by node scripts/counts.mts from the packs: edit the item, never this page -->
# no-opengl

`no-opengl`, a lesson check of the `gpu-painter` pack. [Every check](../../../checks.md) | [Its file](../../../../packs/gpu-painter/checks/no-opengl.json)

OpenGL is not a drawing path in a Dawn-painted app: Dawn (WebGPU on Metal or D3D12) draws everything through the painter. A GL call, a GL constant, an OpenGL header or JUCE's OpenGL module or classes brings back a second drawing path the picture gates do not judge (work order F, F7.6, deleted it for good).

The rule it holds: [gpu-frame-work](../../rules/gpu-painter/gpu-frame-work.md).

## The pattern

Flags ``.

```
\bgl[A-Z][A-Za-z0-9]*\s*\(|\bGL_[A-Z][A-Z0-9_]*\b|#\s*include\s*<\s*(OpenGL|GL|GLES[0-9]*|juce_opengl)/|\bjuce_opengl\b|\bOpenGL(Context|Renderer|PixelFormat|Version|Profile|ShaderProgram|FrameBuffer|Image|Texture|Helpers|Extensions)\b
```

## Refused

```
class Editor : private juce::OpenGLRenderer { void renderOpenGL() override { glClear (GL_COLOR_BUFFER_BIT); } };
```

## Passes

```
void Frame::draw (const gpu::DrawTarget& t) { beginPass (t.encoder, &rp).End(); }
```
