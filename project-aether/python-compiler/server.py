from flask import Flask, request, jsonify
from flask_cors import CORS
import subprocess
import os
import hashlib
import random
import re

# IMPORT YOUR CUSTOM COMPILER BRAIN
import aether_compiler

app = Flask(__name__)
CORS(app)

def get_fallback_hex(token):
    return f"{hashlib.md5(token.encode()).hexdigest()[:2].upper()}"

@app.route('/compile', methods=['POST'])
def compile_code():
    print("\n" + "="*50)
    print("[!!!] INCOMING REQUEST: COMPILE BUILD")
    print("="*50 + "\n")

    data = request.json
    source_code = data.get('source_code', '')
    language = data.get('language', 'aether')

    base_hex_text = ""
    key_file_text = ""
    mutated_hex_text = ""
    bin_file_text = ""
    execution_output = ""

    try:
        if language == 'aether':
            std_bytes = aether_compiler.generate_standard_bytecode(source_code)
            base_hex_text = " ".join(std_bytes)

            key_log, mut_bytes = aether_compiler.mutate_bytecode(std_bytes)
            key_file_text = key_log
            mutated_hex_text = " ".join(mut_bytes)

            for hex_val in mut_bytes:
                binary_val = bin(int(hex_val, 16))[2:].zfill(8)
                bin_file_text += f"{binary_val} "
            
            bin_file_text = bin_file_text.strip()
            execution_output = "[+] Aether Compilation Complete.\n[!] True Stack Machine Bytecode generated.\n[>] Awaiting C++ Virtual Machine for hardware execution..."

        else:
            tokens = re.findall(r'[a-zA-Z_]\w*|\d+|[^\w\s]', source_code)
            unique_tokens = list(dict.fromkeys(tokens))
            pool = [f"{x:02X}" for x in range(256)]
            random.shuffle(pool)
            
            key_map = {}
            key_file_text = "--- [ VISUAL HASH MAP ] ---\n"
            for i, token in enumerate(unique_tokens):
                b_hex = get_fallback_hex(token)
                r_hex = pool[i]
                key_map[b_hex] = r_hex
                key_file_text += f"{token:<10} {b_hex} -> {r_hex}\n"

            for token in tokens:
                b_hex = get_fallback_hex(token)
                r_hex = key_map.get(b_hex, "00")
                base_hex_text += f"{b_hex} "
                mutated_hex_text += f"{r_hex} "
                bin_file_text += f"{bin(int(r_hex, 16))[2:].zfill(8)} "

            if language == 'python':
                with open("temp.py", "w") as f:
                    f.write(source_code)
                result = subprocess.run(["python", "temp.py"], capture_output=True, text=True, timeout=5)
                execution_output = result.stderr if result.returncode != 0 else result.stdout
                if os.path.exists("temp.py"): os.remove("temp.py")
                
            elif language == 'cpp':
                with open("temp.cpp", "w") as f:
                    f.write(source_code)
                compile_process = subprocess.run(["g++", "temp.cpp", "-o", "temp.exe"], capture_output=True, text=True)
                if compile_process.returncode != 0:
                    execution_output = "COMPILATION ERROR:\n" + compile_process.stderr
                else:
                    run_process = subprocess.run(["temp.exe"], capture_output=True, text=True, timeout=5)
                    execution_output = run_process.stderr if run_process.returncode != 0 else run_process.stdout
                if os.path.exists("temp.cpp"): os.remove("temp.cpp")
                if os.path.exists("temp.exe"): os.remove("temp.exe")

    except Exception as e:
        execution_output = f"Execution Error: {str(e)}"

    if not execution_output.strip():
        execution_output = "[No console output]"

    return jsonify({
        "base_hex": base_hex_text.strip(),
        "key_file": key_file_text.strip(),
        "mutated_hex": mutated_hex_text.strip(),
        "bin_file": bin_file_text.strip(),
        "output": execution_output.strip()
    })

@app.route('/parse', methods=['POST'])
def parse_code():
    print("\n" + "="*50)
    print("[!!!] INCOMING REQUEST: PARSE TREE")
    print("="*50 + "\n")

    data = request.json
    source_code = data.get('source_code', '')
    
    lines = [s.strip() for s in source_code.split(';') if s.strip()]
    tree = "PROGRAM_ROOT\n"
    
    for line in lines:
        tree += f"├── STATEMENT: {line}\n"
        tokens = re.findall(r'[a-zA-Z_]\w*|\d+|[=+\-*/()]', line)
        for i, token in enumerate(tokens):
            prefix = "│   └──" if i == len(tokens)-1 else "│   ├──"
            if token.isdigit(): 
                tree += f"{prefix} NUM_LITERAL: {token}\n"
            elif token in "=+-*/()": 
                tree += f"{prefix} OPERATOR: {token}\n"
            else: 
                tree += f"{prefix} IDENTIFIER: {token}\n"
                
    return jsonify({"tree": tree})

if __name__ == '__main__':
    print("[*] Project Aether Engine Linked & Booting on PORT 5000...")
    app.run(port=5000, debug=True)