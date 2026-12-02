//// Convert each shape into a list of points called a RenderPath.

import gleam/list
import shape.{type Path, type Point, Line, Point, ThaiFlower}

/// One path as canvas.mjs setDrawing consumes it (field by field): the
/// polyline, stroke colour/width, and the start and end times (in tenths of a second)
/// between which the reveal runs — so the renderer's clock needs no shape
/// knowledge.
pub type RenderPath {
  RenderPath(
    points: List(Point),
    thickness: Float,
    color: String,
    start: Float,
    end: Float,
  )
}

// ── The canvas (canvas.mjs) ───────────────────────────────────────────────────

/// Replace the drawing being animated in the page's
/// `<canvas id="animation-canvas">` element. If that element doesn't appear within
/// about 10 seconds, this logs an error to the browser console. This keeps the
/// current time, so a drawing that replaces a finished one appears complete. To
/// animate it from the start, also call reset_clock.
@external(javascript, "./canvas.mjs", "setDrawing")
pub fn set_drawing(paths: List(RenderPath)) -> Nil

@external(javascript, "./canvas.mjs", "setBargeDrawing")
pub fn set_barge_drawing(
  paths: List(RenderPath),
  center: Point,
  size: Float,
) -> Nil

/// Set the animation's speed, as a multiple of its normal speed: 1.0 is normal and
/// is where it starts, 0.0 pauses, and a negative rate plays it backward.
/// Time stops at the start of the drawing and when its last path finishes, so
/// playing a finished drawing again takes a call to reset_clock.
@external(javascript, "./canvas.mjs", "setSpeed")
pub fn set_speed(rate: Float) -> Nil

/// Jump the animation back to its start, where the canvas is empty.
@external(javascript, "./canvas.mjs", "resetClock")
pub fn reset_clock() -> Nil

@external(javascript, "./canvas.mjs", "replayDrawing")
pub fn replay_drawing() -> Nil

pub fn render_paths(path: Path, color: String) -> List(RenderPath) {
  let outlines = case path.shape {
    Line(a, b) -> [[a, b]]
    ThaiFlower(center, size) -> flower_outlines(center, size)
  }
  list.map(outlines, fn(points) {
    RenderPath(points, path.thickness, color, path.start, path.end)
  })
}

fn flower_outlines(center: Point, size: Float) -> List(List(Point)) {
  let outer = [
    Point(0.0, 1.0),
    Point(-0.24, 0.58),
    Point(-0.15, 0.32),
    Point(0.0, 0.21),
    Point(0.15, 0.32),
    Point(0.24, 0.58),
  ]
  let inner = [
    Point(0.0, 0.76),
    Point(-0.1, 0.55),
    Point(-0.07, 0.37),
    Point(0.0, 0.3),
    Point(0.07, 0.37),
    Point(0.1, 0.55),
  ]
  // Three vertices per quarter, spaced 30 degrees apart.
  let quarter = [
    Point(0.0, 1.0),
    Point(0.5, 0.8660254037844386),
    Point(0.8660254037844386, 0.5),
  ]
  let ring = list.flatten(quarter_turns(quarter))
  let outlines =
    list.flatten([
      quarter_turns(outer),
      quarter_turns(inner),
      [
        list.map(ring, scale_point(_, 0.18)),
        list.map(ring, scale_point(_, 0.1)),
      ],
    ])

  list.map(outlines, fn(points) {
    let points =
      list.map(points, fn(point) {
        let offset = scale_point(point, size)
        Point(center.x +. offset.x, center.y +. offset.y)
      })
    list.append(points, list.take(points, 1))
  })
}

fn quarter_turns(points: List(Point)) -> List(List(Point)) {
  let right = list.map(points, fn(p) { Point(p.y, 0.0 -. p.x) })
  let down = list.map(points, fn(p) { Point(0.0 -. p.x, 0.0 -. p.y) })
  let left = list.map(points, fn(p) { Point(0.0 -. p.y, p.x) })
  [points, right, down, left]
}

fn scale_point(point: Point, scale: Float) -> Point {
  Point(point.x *. scale, point.y *. scale)
}
