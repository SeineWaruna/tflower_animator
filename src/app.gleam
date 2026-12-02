//// Animator -- an application for program-generated drawings.

import builtins
import data
import drawing
import editor
import errors
import examples
import gleam/float
import gleam/int
import gleam/list
import gleam/result
import gleam/string
import lustre
import lustre/attribute as attr
import lustre/effect.{type Effect}
import lustre/element.{type Element}
import lustre/element/html
import lustre/event
import parser
import render
import shape.{type Path, Path, ThaiFlower}

/// Your app's public address, once you've deployed it in Problem 13, such as
/// "https://your-username.github.io/animator/".
pub const public_url = "https://seinewaruna.github.io/tflower_animator/"

/// Set to True if you would like your app's URL included in the course gallery.
pub const include_app_in_gallery = False

/// A link to your video from Problem 14, which anyone with the link can watch.
pub const video_url = ""

/// Set to True if you would like your video included in the course gallery.
pub const include_video_in_gallery = False

const default_code =
  "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(shape_slider, 100)), 0, 10, 2)]\n}\n"

const starter_name = "Starter drawing"

const thai_flower_name = "thai_flower"

// ── Model ──────────────────────────────────────────────────────────────────────

pub type Model {
  Model(
    // The code in the editor.
    source: String,
    // Whether the code editor is shown.
    code_open: Bool,
    output: String,
    playing: Bool,
    shape_slider: Int,
    speed: Float,
    drawing_name: String,
    drawings: List(data.Drawing),
  )
}

pub type Msg {
  SetCode(String)
  SetShape(String)
  SetSpeed(String)
  SelectDrawing(String)

  // Layout controls
  ToggleCode
  TogglePlayback
  Replay
  ReplayKey(String)
}

// ── Init ───────────────────────────────────────────────────────────────────────

pub fn init(_flags: Nil) -> #(Model, Effect(Msg)) {
  let #(saved_drawings, saved_selection) =
    result.unwrap(data.load_library(), #(
      [#(starter_name, default_code), ..examples.all],
      thai_flower_name,
    ))
  // Older libraries used the empty name for the starter drawing.
  let drawings =
    list.map(saved_drawings, fn(drawing) {
      case drawing {
        #("", source) -> #(starter_name, source)
        drawing -> drawing
      }
    })
  let drawing_name = case saved_selection {
    "" -> starter_name
    name -> name
  }
  let source =
    result.unwrap(list.key_find(drawings, drawing_name), default_code)
  let #(model, preview) =
    update_drawing(
      Model(
        source:,
        code_open: True,
        output: "",
        playing: True,
        shape_slider: 10,
        speed: 1.0,
        drawing_name:,
        drawings:,
      ),
      True,
    )
  #(model, effect.batch([editor.mount(source, SetCode), preview]))
}

// Parse and evaluate a draw function at the given shape-slider value, returning
// the rendered paths on success, or a human-readable message on failure.
fn run_source(shape_slider: Int, source: String) -> Result(List(Path), String) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(msg) -> Error(msg)
    Ok(program) ->
      drawing.try_draw(shape_slider, program)
      // Convert Error(EvalError) to Error(String) with a useful error message.
      |> result.map_error(errors.error_message)
  }
}

// ── Update ─────────────────────────────────────────────────────────────────────

pub fn update(model: Model, msg: Msg) -> #(Model, Effect(Msg)) {
  case msg {
    ToggleCode -> #(Model(..model, code_open: !model.code_open), effect.none())

    TogglePlayback -> {
      let playing = !model.playing
      let speed = case model.speed {
        0.0 -> 1.0
        speed -> speed
      }
      let rate = case playing {
        True -> speed
        False -> 0.0
      }
      #(
        Model(..model, playing:, speed:),
        effect.from(fn(_) { render.set_speed(rate) }),
      )
    }

    Replay -> #(
      Model(..model, playing: True, speed: 1.0),
      effect.from(fn(_) {
        render.replay_drawing()
        render.set_speed(1.0)
      }),
    )
    ReplayKey(key) ->
      case key {
        "r" | "R" -> update(model, Replay)
        _ -> #(model, effect.none())
      }

    // After each keystroke in the editor, evaluate user code and report errors.
    SetCode(text) -> {
      let drawings =
        list.map(model.drawings, fn(drawing) {
          let #(name, _) = drawing
          case name == model.drawing_name {
            True -> #(name, text)
            False -> drawing
          }
        })
      let #(model, preview) =
        update_drawing(Model(..model, source: text, drawings:), True)
      #(model, effect.batch([save_library(model), preview]))
    }
    SelectDrawing("") -> {
      let name = string.trim(data.prompt_drawing_name())
      case name == "", list.key_find(model.drawings, name) {
        False, Error(_) ->
          open_drawing(
            Model(
              ..model,
              drawings: list.append(model.drawings, [#(name, default_code)]),
            ),
            name,
            default_code,
          )
        _, _ -> #(model, effect.none())
      }
    }
    SelectDrawing(name) ->
      case list.key_find(model.drawings, name) {
        Ok(source) -> open_drawing(model, name, source)
        Error(_) -> #(model, effect.none())
      }
    SetShape(value) ->
      case int.parse(value) {
        Ok(shape_slider) -> update_drawing(Model(..model, shape_slider:), False)
        Error(_) -> #(model, effect.none())
      }
    SetSpeed(value) ->
      case
        result.or(
          float.parse(value),
          int.parse(value) |> result.map(int.to_float),
        )
      {
        Ok(speed) -> #(
          Model(..model, speed:, playing: speed != 0.0),
          effect.from(fn(_) { render.set_speed(speed) }),
        )
        Error(_) -> #(model, effect.none())
      }
  }
}

fn open_drawing(
  model: Model,
  name: String,
  source: String,
) -> #(Model, Effect(Msg)) {
  let #(model, preview) =
    update_drawing(Model(..model, drawing_name: name, source:), True)
  #(
    model,
    effect.batch([editor.mount(source, SetCode), save_library(model), preview]),
  )
}

fn save_library(model: Model) -> Effect(Msg) {
  effect.from(fn(_) { data.save_library(model.drawings, model.drawing_name) })
}

fn update_drawing(model: Model, restart: Bool) -> #(Model, Effect(Msg)) {
  case run_source(model.shape_slider, model.source) {
    Ok(paths) -> {
      let strokes = list.flat_map(paths, render.render_paths(_, "#cfe3ff"))
      let model = case restart {
        True -> Model(..model, playing: True, speed: 1.0)
        False -> model
      }
      #(
        Model(..model, output: ""),
        effect.from(fn(_) {
          case restart {
            True -> {
              render.reset_clock()
              render.set_speed(1.0)
            }
            False -> Nil
          }
          case model.drawing_name, paths {
            "thai_flower", [Path(ThaiFlower(center, size), _, _, _)] ->
              render.set_barge_drawing(strokes, center, size)
            _, _ -> render.set_drawing(strokes)
          }
        }),
      )
    }
    Error(msg) -> #(
      Model(..model, output: msg),
      effect.from(fn(_) { render.set_drawing([]) }),
    )
  }
}

// ── View ──────────────────────────────────────────────────────────────────
//
// Two side-by-side panes: the code editor on the left and its rendered output on
// the right. The code column can be hidden to expand the right pane.

pub fn view(model: Model) -> Element(Msg) {
  let app_class = case model.code_open {
    True -> "app"
    False -> "app code-hidden"
  }
  // The code column still exists even when hidden (CSS collapses it) so the
  // mounted CodeMirror editor keeps its state across show/hide.
  html.div([attr.class(app_class)], [
    html.div([attr.class("code-col")], [
      editor.view_panel(ToggleCode),
    ]),
    view_anim(model),
  ])
}

fn view_anim(model: Model) -> Element(Msg) {
  let playback_label = case model.playing {
    True -> "Pause"
    False -> "Play"
  }
  html.div([attr.class("canvas-area")], [
    view_reveal_code(model),
    html.canvas([
      attr.id("animation-canvas"),
      attr.class("canvas"),
      attr.tabindex(0),
      attr.attribute("aria-label", "Animation preview. Press R to replay."),
      event.on_keydown(ReplayKey),
    ]),
    case model.output {
      "" -> element.none()
      error ->
        html.pre([attr.class("output"), attr.attribute("role", "status")], [
          html.text(error),
        ])
    },
    html.div([attr.class("playback-controls")], [
      html.label([], [
        html.text("Drawing"),
        html.select(
          [
            attr.attribute("data-test-id", "drawing-select"),
            attr.value(model.drawing_name),
            event.on_change(SelectDrawing),
          ],
          [
            html.option([attr.value("")], "New drawing…"),
            ..list.map(model.drawings, fn(drawing) {
              let #(name, _) = drawing
              html.option(
                [attr.value(name), attr.selected(model.drawing_name == name)],
                case name == thai_flower_name {
                  True -> "Thai Flower"
                  False -> name
                },
              )
            })
          ],
        ),
      ]),
      html.label([], [
        html.text("Shape " <> int.to_string(model.shape_slider)),
        html.input([
          attr.type_("range"),
          attr.min("0"),
          attr.max("100"),
          attr.step("1"),
          attr.value(int.to_string(model.shape_slider)),
          attr.attribute("data-test-id", "shape-slider"),
          event.on_input(SetShape),
        ]),
      ]),
      html.label([], [
        html.text("Speed " <> float.to_string(model.speed) <> "×"),
        html.input([
          attr.type_("range"),
          attr.min("-2"),
          attr.max("2"),
          attr.step("0.1"),
          attr.value(float.to_string(model.speed)),
          attr.attribute("data-test-id", "speed-slider"),
          event.on_input(SetSpeed),
        ]),
      ]),
      html.button([attr.class("icon-btn"), event.on_click(TogglePlayback)], [
        html.text(playback_label),
      ]),
      html.button([attr.class("icon-btn"), event.on_click(Replay)], [
        html.text("Replay"),
      ]),
    ]),
  ])
}

// The button that brings the code column back, overlaid on the top-left of the
// right pane. Nothing is rendered while the column is already showing (its own
// header holds the button that hides it).
fn view_reveal_code(model: Model) -> Element(Msg) {
  case model.code_open {
    True -> element.none()
    False ->
      html.button(
        [
          attr.class("icon-btn reveal-code"),
          attr.attribute("title", "Show code"),
          event.on_click(ToggleCode),
        ],
        [html.text("⟩")],
      )
  }
}

// ── Main ───────────────────────────────────────────────────────────────────────

pub fn main() -> Nil {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}
