//// The library of saved drawings. A drawing is a name and the source of its draw
//// function.

import gleam/dynamic/decode
import gleam/json
import gleam/list
import gleam/result

pub type Drawing =
  #(String, String)

const library_key = "animator.library"

pub fn load_library() -> Result(#(List(Drawing), String), Nil) {
  use text <- result.try(storage_get(library_key))
  case json.parse(text, library_decoder()) {
    Ok(#(drawings, selected)) ->
      case list.key_find(drawings, selected) {
        Ok(_) -> Ok(#(drawings, selected))
        Error(_) -> Error(Nil)
      }
    Error(_) -> Error(Nil)
  }
}

fn library_decoder() -> decode.Decoder(#(List(Drawing), String)) {
  let drawing = {
    use name <- decode.field("name", decode.string)
    use source <- decode.field("source", decode.string)
    decode.success(#(name, source))
  }
  use drawings <- decode.field("drawings", decode.list(drawing))
  use selected <- decode.field("selected", decode.string)
  decode.success(#(drawings, selected))
}

pub fn save_library(drawings: List(Drawing), selected: String) -> Nil {
  let entries =
    json.array(drawings, fn(drawing) {
      let #(name, source) = drawing
      json.object([
        #("name", json.string(name)),
        #("source", json.string(source)),
      ])
    })
  let library =
    json.object([
      #("drawings", entries),
      #("selected", json.string(selected)),
    ])
  storage_set(library_key, json.to_string(library))
}

// ── localStorage (data_ffi.mjs) ───────────────────────────────────────────────

/// The string stored in localStorage under key, or an Error if there isn't one.
@external(javascript, "./data_ffi.mjs", "storageGet")
pub fn storage_get(key: String) -> Result(String, Nil)

/// Store value in localStorage under key, replacing anything already there. If that
/// isn't possible, this logs the reason to the browser console.
@external(javascript, "./data_ffi.mjs", "storageSet")
pub fn storage_set(key: String, value: String) -> Nil

// ── The new-drawing prompt (data_ffi.mjs) ─────────────────────────────────────

/// Prompt the user to name a new drawing; "" (empty string) means they
/// cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptDrawingName")
pub fn prompt_drawing_name() -> String
