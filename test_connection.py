"""
Quick Oracle Connection Test
=============================
Run this before starting the backend to verify your connection works.
"""

import oracledb

# Oracle Database Configuration - nl2sql
ORACLE_CONFIG = {
    "user": "nl2sql",           # Username: nl2sql
    "password": "nl2sql123",    # Password: nl2sql123
    "host": "localhost",        # Hostname: localhost
    "port": 1521,               # Port: 1521
    "service_name": "XEPDB1"    # Service name: XEPDB1
}

print("\n" + "="*60)
print("🔍 Testing Oracle Connection...")
print("="*60)

try:
    # Build connection string
    dsn = f"{ORACLE_CONFIG['host']}:{ORACLE_CONFIG['port']}/{ORACLE_CONFIG['service_name']}"
    print(f"\n📡 Connecting to: {dsn}")
    print(f"👤 User: {ORACLE_CONFIG['user']}")
    
    # Attempt connection
    connection = oracledb.connect(
        user=ORACLE_CONFIG['user'],
        password=ORACLE_CONFIG['password'],
        dsn=dsn
    )
    
    print("\n✅ CONNECTION SUCCESSFUL!")
    
    # Get database info
    cursor = connection.cursor()
    
    cursor.execute("SELECT BANNER FROM V$VERSION WHERE ROWNUM = 1")
    version = cursor.fetchone()[0]
    print(f"✅ Version: {version}")
    
    cursor.execute("SELECT USER FROM DUAL")
    current_user = cursor.fetchone()[0]
    print(f"✅ Connected as: {current_user}")
    
    cursor.execute("SELECT COUNT(*) FROM USER_TABLES")
    table_count = cursor.fetchone()[0]
    print(f"✅ Tables found: {table_count}")
    
    if table_count > 0:
        cursor.execute("SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME")
        tables = [row[0] for row in cursor.fetchall()]
        print(f"✅ Table names: {', '.join(tables)}")
    
    cursor.close()
    connection.close()
    
    print("\n" + "="*60)
    print("🎉 Your Oracle connection is working!")
    print("="*60)
    print("\n✅ You can now run: python backend.py")
    print("✅ Then open: http://localhost:3000")
    print()
    
except oracledb.DatabaseError as e:
    error_obj, = e.args
    print(f"\n❌ DATABASE ERROR: {error_obj.message}")
    print("\n🔧 Troubleshooting Steps:")
    print("="*60)
    
    if "ORA-12541" in str(error_obj.message):
        print("❌ Oracle listener is not running")
        print("   Fix: Run 'lsnrctl status' to check")
        print("   Fix: Start Oracle service in Windows Services")
        
    elif "ORA-01017" in str(error_obj.message):
        print("❌ Invalid username/password")
        print("   Fix: Check your password in this script")
        print("   Fix: Try connecting with SQL Developer first")
        
    elif "ORA-12154" in str(error_obj.message):
        print("❌ Service name not found")
        print("   Fix: Try 'XE' instead of 'XEPDB1'")
        print("   Fix: Try 'TEST' or 'ORCL'")
        print("   Fix: Run 'lsnrctl status' to see available services")
    
    print("\n💡 Common Service Names to Try:")
    print("   - XEPDB1  (Oracle XE 21c pluggable database)")
    print("   - XE      (Oracle XE 11g/18c root)")
    print("   - ORCL    (Oracle Enterprise)")
    print("   - TEST    (Your custom service name)")
    print()
    
except Exception as e:
    print(f"\n❌ ERROR: {str(e)}")
    print("\n🔧 Quick Checks:")
    print("="*60)
    print("1. Is Oracle installed? Check SQL Developer works")
    print("2. Is Oracle running? Check Services (services.msc)")
    print("3. Run: lsnrctl status")
    print("4. Run: sqlplus SYSTEM/yourpassword@localhost:1521/XEPDB1")
    print()

