//! Thin CLI around the `open_board_format` crate's validators.
//!
//! Usage: open-board-validator <file.obf|file.obz|file.obl> [...]
//! Prints a JSON array of reports, one per input path.

use open_board_format::{ValidationIssue, ValidationReport, ValidationSeverity, validate_obf_json, validate_obz};
use open_board_logging::{from_str as parse_obl, validate as validate_obl};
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

    match ext.as_str() {
        "obf" => match std::fs::read(path)
            .map_err(|e| e.to_string())
            .and_then(|data| validate_obf_json(&data).map_err(|e| e.to_string()))
        {
            Ok(report) => {
                let mut value = report_json(&report);
                value["path"] = json!(path);
                value
            }
            Err(error) => error_report(path, &error),
        },
        "obz" => match std::fs::read(path)
            .map_err(|e| e.to_string())
            .and_then(|data| validate_obz(&data).map_err(|e| e.to_string()))
        {
            Ok(report) => {
                let mut value = report_json(&report);
                value["path"] = json!(path);
                value
            }
            Err(error) => error_report(path, &error),
        },
        "obl" => match std::fs::read_to_string(path).map_err(|e| e.to_string()) {
            Ok(text) => match parse_obl(&text) {
                Ok(log) => match validate_obl(&log) {
                    Ok(()) => json!({
                        "path": path,
                        "valid": true,
                        "issues": [],
                    }),
                    Err(errors) => {
                        let issues: Vec<Value> = errors
                            .iter()
                            .map(|error| {
                                json!({
                                    "severity": "error",
                                    "path": "obl",
                                    "message": error.to_string(),
                                })
                            })
                            .collect();
                        json!({
                            "path": path,
                            "valid": false,
                            "issues": issues,
                        })
                    }
                },
                Err(error) => error_report(path, &error.to_string()),
            },
            Err(error) => error_report(path, &error),
        },
        _ => error_report(path, &format!("unsupported extension: .{ext}")),
    }
}

fn error_report(path: &str, error: &str) -> Value {
    json!({
        "path": path,
        "valid": false,
        "error": error,
        "issues": [],
    })
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("usage: open-board-validator <file.obf|file.obz|file.obl> [...]");
        std::process::exit(2);
    }
    let reports: Vec<Value> = args.iter().map(|path| validate_path(path)).collect();
    println!("{}", serde_json::to_string(&reports).expect("serialize reports"));
}
