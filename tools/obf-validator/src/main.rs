//! Thin CLI around the `open_board_format` crate's validators.
//!
//! Usage: obf-validator <file.obf|file.obz> [...]
//! Prints a JSON array of reports, one per input path.

use open_board_format::{ValidationIssue, ValidationReport, ValidationSeverity, validate_obf_json, validate_obz};
use serde_json::{Value, json};
use std::path::Path;

fn issue_json(issue: &ValidationIssue) -> Value {
    json!({
        "severity": match issue.severity {
            ValidationSeverity::Error => "error",
            ValidationSeverity::Warning => "warning",
        },
        "path": issue.path,
        "message": issue.message,
    })
}

fn report_json(report: &ValidationReport) -> Value {
    json!({
        "valid": report.is_valid(),
        "issues": report.issues.iter().map(issue_json).collect::<Vec<_>>(),
    })
}

fn validate_path(path: &str) -> Value {
    let ext = Path::new(path)
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();

    let result = match ext.as_str() {
        "obf" => std::fs::read(path)
            .map_err(|e| e.to_string())
            .and_then(|data| validate_obf_json(&data).map_err(|e| e.to_string())),
        "obz" => std::fs::read(path)
            .map_err(|e| e.to_string())
            .and_then(|data| validate_obz(&data).map_err(|e| e.to_string())),
        _ => Err(format!("unsupported extension: .{ext}")),
    };

    match result {
        Ok(report) => {
            let mut value = report_json(&report);
            value["path"] = json!(path);
            value
        }
        Err(error) => json!({
            "path": path,
            "valid": false,
            "error": error,
            "issues": [],
        }),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("usage: obf-validator <file.obf|file.obz> [...]");
        std::process::exit(2);
    }
    let reports: Vec<Value> = args.iter().map(|path| validate_path(path)).collect();
    println!("{}", serde_json::to_string(&reports).expect("serialize reports"));
}
