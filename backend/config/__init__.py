import pymysql

# Configure PyMySQL as the MySQLdb driver for Django on Windows / Python 3.14.
pymysql.version_info = (2, 2, 7, "final", 0)
pymysql.install_as_MySQLdb()
