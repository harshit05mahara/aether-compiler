from flask import Flask, request, jsonify
from flask_cors import CORS
import random
import re
import subprocess
import os
import hashlib

app = Flask(__name__)
CORS(app)

def get_actual_hex(token):
    # Generates the permanent, standard 'Actual Code' Hex for any given word
    return f"0x{hashlib.md5(token.encode()).hexdigest()[:2].upper()}"

@app.route('/compile', methods=['POST'])
def compile_code():
    data = request.json
    source_code = data.get('source_code', '')
    language = data.get('language', 'python')

    tokens = re.findall(r'[a-zA-Z_]\w*|\d+|[^\w\s]', source_code)
    unique_tokens = list(dict.fromkeys(tokens))
    
    # ==========================================
    # FILE 1: ACTUAL CODE HEX 
    # ==========================================
    base_hex_text = ""
    for token in tokens:
        base_hex_text += f"{get_actual_hex(token)} "

    # ==========================================
    # FILE 2: THE GENERATOR KEY 
    # ==========================================
    pool = list(range(256))
    random.shuffle(pool)

    key_map = {}
    key_file_text = "--- [ POLYMORPHIC KEY ] ---\n"
    for i, token in enumerate(unique_tokens):
        b_hex = get_actual_hex(token)
        r_hex = f"0x{pool[i]:02X}"
        key_map[b_hex] = r_hex
        # Map: Token -> Actual Hex -> Random Hex
        key_file_text += f"{token:<10} {b_hex} -> {r_hex}\n"
    key_file_text += "---------------------------\n"

    # ==========================================
    # FILE 3 & 4: RANDOM HEX & RANDOM BINARY
    # ==========================================
    mutated_hex_text = ""
    bin_file_text = ""
    
    for token in tokens:
        b_hex = get_actual_hex(token)
        # Swap Actual Hex for Random Hex
        r_hex = key_map.get(b_hex, "0x00") 
        mutated_hex_text += f"{r_hex} "
        
        # Convert Random Hex to Binary
        binary_val = bin(int(r_hex, 16))[2:].zfill(8)
        bin_file_text += f"{binary_val} "

    # ==========================================
    # TERMINAL EXECUTION
    # ==========================================
    execution_output = ""
    try:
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
            
        elif language == 'aether':
            execution_output = "[!] Aether Tokenizer executed."
    except Exception as e:
        execution_output = f"Execution Error: {str(e)}"

    if not execution_output.strip():
        execution_output = "[No console output]"

    return jsonify({
        "base_hex": base_hex_text.strip(),
        "key_file": key_file_text,
        "mutated_hex": mutated_hex_text.strip(),
        "bin_file": bin_file_text.strip(),
        "output": execution_output.strip()
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)